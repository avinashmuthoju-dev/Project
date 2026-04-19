import asyncio
from fastapi import WebSocket
from backend.phase3.room_manager import rooms, remove_room, create_room
from backend.phase4.elo import compute_elo
from backend.phase4.db import get_elo, update_elo
from backend.phase4.leaderboard import broadcast_leaderboard

game_connections = {}
rematch_requests = {}
rematch_timers = {}

def check_winner(board):
    wins = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ]
    for a, b, c in wins:
        if board[a] and board[a] == board[b] == board[c]:
            return board[a]
    if "" not in board:
        return "draw"
    return None

async def resolve_elo(player_x, player_o, result):
    rating_x = get_elo(player_x)
    rating_o = get_elo(player_o)
    if result == "X":
        score_x = 1.0
    elif result == "O":
        score_x = 0.0
    else:
        score_x = 0.5
    new_x, new_o = compute_elo(rating_x, rating_o, score_x)
    update_elo(player_x, new_x)
    update_elo(player_o, new_o)
    await broadcast_leaderboard()

async def handle_game(websocket: WebSocket, room_id: str, uid: str):
    await websocket.accept()

    room = rooms.get(room_id)
    if not room:
        await websocket.close()
        return

    if room_id not in game_connections:
        game_connections[room_id] = {}

    game_connections[room_id][uid] = websocket
    players = room["players"]

    if uid == players[0]:
        symbol = "X"
    else:
        symbol = "O"

    await websocket.send_json({
        "type": "init",
        "symbol": symbol,
        "board": room["board"],
        "turn": room["turn"],
        "players": players
    })

    try:
        while True:
            data = await websocket.receive_json()

            # ========== GAME MOVE ==========
            if data.get("type") == "move":
                index = data["index"]

                if room["turn"] != uid:
                    continue
                if room["board"][index] != "":
                    continue

                room["board"][index] = symbol
                result = check_winner(room["board"])

                other = players[1] if uid == players[0] else players[0]
                room["turn"] = other

                for p in players:
                    if p in game_connections.get(room_id, {}):
                        try:
                            await game_connections[room_id][p].send_json({
                                "type": "update",
                                "board": room["board"],
                                "turn": room["turn"],
                                "result": result
                            })
                        except:
                            pass

                # ── FIX: after game ends, update Elo but DON'T close
                # connections and DON'T break — keep loop alive for rematch
                if result:
                    await resolve_elo(players[0], players[1], result)

            # ========== REMATCH REQUEST ==========
            elif data.get("type") == "rematch_request":
                if room_id not in rematch_requests:
                    rematch_requests[room_id] = set()

                rematch_requests[room_id].add(uid)

                if len(rematch_requests[room_id]) == 2:
                    old_players = players.copy()

                    if room_id in rematch_timers:
                        rematch_timers[room_id].cancel()
                        rematch_timers.pop(room_id, None)

                    new_room_id = create_room(old_players[0], old_players[1])

                    for p in old_players:
                        if p in game_connections.get(room_id, {}):
                            try:
                                await game_connections[room_id][p].send_json({
                                    "type": "rematch_start",
                                    "room_id": new_room_id
                                })
                            except:
                                pass

                    if room_id in game_connections:
                        for ws in game_connections[room_id].values():
                            try:
                                await ws.close()
                            except:
                                pass
                        del game_connections[room_id]

                    remove_room(room_id)
                    rematch_requests.pop(room_id, None)
                    break

                else:
                    other = players[1] if uid == players[0] else players[0]

                    if other in game_connections.get(room_id, {}):
                        try:
                            await game_connections[room_id][other].send_json({
                                "type": "rematch_request"
                            })
                        except:
                            pass

                    if room_id not in rematch_timers:
                        async def timeout_rematch():
                            await asyncio.sleep(5)
                            if room_id in rematch_requests and len(rematch_requests[room_id]) == 1:
                                for p in players:
                                    if p in game_connections.get(room_id, {}):
                                        try:
                                            await game_connections[room_id][p].send_json({
                                                "type": "rematch_timeout",
                                                "message": "Rematch offer expired"
                                            })
                                        except:
                                            pass

                                if room_id in game_connections:
                                    for ws in game_connections[room_id].values():
                                        try:
                                            await ws.close()
                                        except:
                                            pass
                                    del game_connections[room_id]

                                remove_room(room_id)
                                rematch_requests.pop(room_id, None)
                                rematch_timers.pop(room_id, None)

                        rematch_timers[room_id] = asyncio.create_task(timeout_rematch())

            # ========== REMATCH DECLINE ==========
            elif data.get("type") == "rematch_decline":
                other = players[1] if uid == players[0] else players[0]

                if room_id in rematch_timers:
                    rematch_timers[room_id].cancel()
                    rematch_timers.pop(room_id, None)

                if other in game_connections.get(room_id, {}):
                    try:
                        await game_connections[room_id][other].send_json({
                            "type": "rematch_declined",
                            "by": uid
                        })
                    except:
                        pass

                if room_id in game_connections:
                    for ws in game_connections[room_id].values():
                        try:
                            await ws.close()
                        except:
                            pass
                    del game_connections[room_id]

                remove_room(room_id)
                rematch_requests.pop(room_id, None)
                break

    # ========== DISCONNECT HANDLER ==========
    except:
        room = rooms.get(room_id)

        if room:
            players = room["players"]

            if room_id in rematch_timers:
                rematch_timers[room_id].cancel()
                rematch_timers.pop(room_id, None)

            if room_id in rematch_requests:
                other = players[1] if uid == players[0] else players[0]
                if other in game_connections.get(room_id, {}):
                    try:
                        await game_connections[room_id][other].send_json({
                            "type": "opponent_left_rematch"
                        })
                    except:
                        pass
                rematch_requests.pop(room_id, None)
            else:
                if uid == players[1]:
                    opponent = players[0]
                    result = "X"
                else:
                    opponent = players[1]
                    result = "O"

                if opponent in game_connections.get(room_id, {}):
                    try:
                        await game_connections[room_id][opponent].send_json({
                            "type": "game_over",
                            "result": "win_by_disconnect"
                        })
                    except:
                        pass

                await resolve_elo(players[0], players[1], result)

            if room_id in game_connections:
                for ws in game_connections[room_id].values():
                    try:
                        await ws.close()
                    except:
                        pass
                del game_connections[room_id]

            remove_room(room_id)
