import uuid
rooms={}
user_room={}
def create_room(user1,user2):
    room_id=str(uuid.uuid4())
    rooms[room_id]={
        "players":[user1,user2],
        "board":[""]*9,
        "turn":user1
    }
    user_room[user1]=room_id
    user_room[user2]=room_id
    return room_id

def get_room(room_id):
    return rooms.get(room_id)

def remove_room(room_id):
    if room_id in rooms:
        for user in rooms[room_id]["players"]:
            user_room.pop(user,None)
        del rooms[room_id]