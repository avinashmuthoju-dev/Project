import pymongo
import os
from dotenv import load_dotenv

load_dotenv()

def get_mongo_collection():
    client = pymongo.MongoClient(os.getenv("MONGO_URI"))
    db = client[os.getenv("MONGO_DB")]
    return db[os.getenv("MONGO_COLLECTION")]

def upsert_profile_image(collection, uid, image_data):
    collection.update_one(
        {"uid": uid},
        {"$set": {"uid": uid, "image": image_data}},
        upsert=True
    )
def get_all_images():
    collection = get_mongo_collection()
    
    images = {}

    for doc in collection.find():
        uid = doc.get("uid")
        image = doc.get("image")

        if uid and image:
            images[uid] = image

    return images