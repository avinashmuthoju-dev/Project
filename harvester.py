import csv
import requests
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.database.mysql_client import get_mysql_connection, insert_user_metadata
from backend.database.mongo_client import get_mongo_collection, upsert_profile_image

def run_harvester():
    try:
        mysql_db = get_mysql_connection()
        mysql_cursor = mysql_db.cursor()
        image_collection = get_mongo_collection()
    except Exception as e:
        print(f"Database connection failed: {e}")
        return

    csv_path = "batch_data/batch_data.csv"
    
    if not os.path.exists(csv_path):
        print(f"Error: {csv_path} not found.")
        return

    with open(csv_path, mode='r') as file:
        reader = csv.DictReader(file)
        for row in reader:
            uid = row['uid']
            name = row['name']
            
            url = f"{row['website_url'].rstrip('/')}/images/pfp.jpg"
            if not url.startswith("http"): 
                url = "http://" + url

            try:
                response = requests.get(url, timeout=5)
                
                if response.status_code == 200:
                    image_data = response.content

                    insert_user_metadata(mysql_cursor, uid, name)
                    upsert_profile_image(image_collection, uid, image_data)
                    
                    mysql_db.commit()
                    print(f"Processed: {uid}")
                else:
                    print(f"Skipped {uid}: HTTP {response.status_code}")

            except Exception as e:
                print(f"Error on {uid}: {e}")
                continue

    mysql_db.close()
    print("--- Harvester Pipeline Complete ---")

if __name__ == "__main__":
    run_harvester()