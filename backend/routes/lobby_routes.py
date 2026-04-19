from fastapi import APIRouter,WebSocket
from backend.phase3.lobby import handle_lobby

router=APIRouter()

@router.websocket("/ws/lobby")
async def lobby_ws(websocket:WebSocket):
    uid=websocket.query_params.get("uid")
    await handle_lobby(websocket,uid)