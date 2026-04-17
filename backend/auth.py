from backend.database.mongo_client import get_all_images
from backend.database.mysql_client import user_exists, set_online
from utils.facial_recognition_module import find_closest_match, build_encodings_cache


_cached_encodings = None

def authenticate_user(input_image):
    global _cached_encodings

    if _cached_encodings is None:
        print("[CACHE] Building encodings cache for the first time...")
        raw_images = get_all_images()
        _cached_encodings = build_encodings_cache(raw_images)
        print(f"[CACHE] Built cache for {len(_cached_encodings)} users.")

    uid = find_closest_match(input_image, _cached_encodings)

    if uid is None:
        return {"status": "fail", "message": "No match found"}

    if not user_exists(uid):    
        return {"status": "fail", "message": "User not found"}

    set_online(uid)
    
    return {
        "status": "success",
        "uid": uid
    }