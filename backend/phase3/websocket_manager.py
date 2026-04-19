from fastapi import WebSocket
connections={}

async def connect(uid:str,websocket:WebSocket):
    await websocket.accept()
    connections[uid]=websocket

def disconnect(uid:str):
    if uid in connections:
        del connections[uid]

async def send_to(uid:str,message:dict):
    try:
        if uid in connections:
            await connections[uid].send_json(message)
    except:
        disconnect(uid)

async def broadcast(message:dict):
    to_remove=[]
    for uid,ws in connections.items():
        try:
            await ws.send_json(message)
        except:
            to_remove.append(uid)
    for uid in to_remove:
        disconnect(uid)
