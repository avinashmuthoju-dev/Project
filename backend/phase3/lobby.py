from fastapi import WebSocket
from backend.phase3.websocket_manager import connect,disconnect,broadcast,send_to,connections
from backend.phase3.room_manager import create_room
from backend.database.mysql_client import set_online
from backend.phase4.db import set_offline

async def handle_lobby(websocket:WebSocket,uid:str):
    await connect(uid,websocket)
    set_online(uid)
    await broadcast({
        "type":"users",
        "users":list(connections.keys())
    })
    try:
        while True:
            data=await websocket.receive_json()
            if data["type"]=="challenge":
                target=data["to"]
                await send_to(target,{
                    "type":"challenge_request",
                    "from":uid
                })
            elif data["type"]=="accept":
                opponent=data["from"]
                room_id=create_room(uid,opponent)
                await send_to(opponent,{
                    "type":"start_game",
                    "room_id":room_id
                })
                await send_to(uid,{
                    "type":"start_game",
                    "room_id":room_id
                })
            elif data["type"]=="decline":
                opponent=data["from"]
                await send_to(opponent,{
                    "type":"challenge_declined",
                    "by":uid
                })
    except:
        disconnect(uid)
        set_offline(uid)
        await broadcast({
            "type":"users",
            "users":list(connections.keys())
        })
