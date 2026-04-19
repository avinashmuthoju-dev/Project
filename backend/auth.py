from backend.database.mongo_client import get_all_images
from backend.database.mysql_client import user_exists, set_online
from utils.facial_recognition_module import find_closest_match, build_encodings_cache

import time

_cached_encodings = None

def authenticate_user(input_image):
    global _cached_encodings

    start = time.time()
    print("\n[DEBUG] --- LOGIN START ---")

    # DEBUG SHORT-CIRCUIT
    if input_image == "test":
        return {"status": "fail"}

    # BUILD CACHE ONLY ONCE
    if _cached_encodings is None:
        print("[CACHE] Building encodings cache for the first time...")
        raw_images = get_all_images()
        _cached_encodings = build_encodings_cache(raw_images)
        print(f"[CACHE] Built cache for {len(_cached_encodings)} users.")

    t1 = time.time()
    print(f"[DEBUG] Before face match: {t1 - start:.2f}s")

    uid = find_closest_match(input_image, _cached_encodings)

    t2 = time.time()
    print(f"[DEBUG] Face match time: {t2 - t1:.2f}s")

    print(f"[DEBUG] TOTAL TIME: {time.time() - start:.2f}s")

    if uid is None:
        return {"status": "fail", "message": "No match found"}

    if not user_exists(uid):
        return {"status": "fail", "message": "User not found"}

    set_online(uid)

    return {
        "status": "success",
        "uid": uid
    }