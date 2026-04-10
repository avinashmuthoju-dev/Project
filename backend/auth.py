from backend.database.mongo_client import get_all_images
from backend.database.mysql_client import user_exists, set_online
from utils.facial_recognition_module import find_closest_match

def authenticate_user(input_image):
    db_images = get_all_images()
    uid = find_closest_match(input_image, db_images)

    if uid is None:
        return {"status": "fail", "message": "No match found"}

    if not user_exists(uid):    
        return {"status": "fail", "message": "User not found"}

    set_online(uid)
    
    return {
        "status": "success",
        "uid": uid
    }