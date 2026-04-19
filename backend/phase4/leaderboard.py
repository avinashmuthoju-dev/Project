from fastapi import WebSocket
from backend.phase4.db import get_leaderboard

leaderboard_connections=[]

async def handle_leaderboard(websocket:WebSocket):
    await websocket.accept()
    leaderboard_connections.append(websocket)
    data=get_leaderboard()
    await websocket.send_json({"type":"leaderboard","data":data})
    try:
        while True:
            await websocket.receive_text()
    except:
        if websocket in leaderboard_connections:
            leaderboard_connections.remove(websocket)

async def broadcast_leaderboard():
    data=get_leaderboard()
    to_remove=[]
    for ws in leaderboard_connections:
        try:
            await ws.send_json({"type":"leaderboard","data":data})
        except:
            to_remove.append(ws)
    for ws in to_remove:
        leaderboard_connections.remove(ws)
