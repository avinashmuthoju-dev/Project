from fastapi import APIRouter,WebSocket
from backend.phase4.leaderboard import handle_leaderboard

router=APIRouter()

@router.websocket("/ws/leaderboard")
async def leaderboard_ws(websocket:WebSocket):
    await handle_leaderboard(websocket)
