from fastapi import APIRouter,WebSocket
from backend.phase3.game import handle_game

router=APIRouter()

@router.websocket("/ws/game/{room_id}")
async def game_ws(websocket:WebSocket,room_id:str):
    uid=websocket.query_params.get("uid")
    if not uid:
        await websocket.close()
        return
    await handle_game(websocket,room_id,uid)
