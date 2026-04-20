from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from backend.auth import authenticate_user
from backend.database.mysql_client import set_offline
from backend.routes import lobby_routes, game_routes, leaderboard_routes
import os

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class LoginRequest(BaseModel):
    image: str

class LogoutRequest(BaseModel):
    uid: str

@app.post("/login")
def login(data: LoginRequest):
    image_data = data.image
    if "," in image_data:
        image_data = image_data.split(",")[1]
    print(f"[DEBUG] Received image, length: {len(image_data)}")
    result = authenticate_user(image_data)
    return result

@app.post("/logout")
def logout(data: LogoutRequest):
    set_offline(data.uid)
    return {"status": "success", "message": "Logged out successfully"}

app.include_router(lobby_routes.router)
app.include_router(game_routes.router)
app.include_router(leaderboard_routes.router)

# This must always be LAST
app.mount("/", StaticFiles(directory=os.path.join(os.path.dirname(__file__), "..", "frontend"), html=True), name="static")