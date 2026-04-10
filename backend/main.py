from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
import base64

from backend.auth import authenticate_user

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


@app.post("/login")
def login(data: LoginRequest):
    # Strip MIME prefix if present
    image_data = data.image
    if "," in image_data:
        image_data = image_data.split(",")[1]  # Get pure Base64
    
    print(f"[DEBUG] Received image, length: {len(image_data)}")
    
    result = authenticate_user(image_data)
    return result