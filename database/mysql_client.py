import mysql.connector
import os
from dotenv import load_dotenv

load_dotenv()

def get_mysql_connection():
    return mysql.connector.connect(
        host=os.getenv("MYSQL_HOST"),
        user=os.getenv("MYSQL_USER"),
        password=os.getenv("MYSQL_PASSWORD"),
        database=os.getenv("MYSQL_DATABASE")
    )

def insert_user_metadata(cursor, uid, name):
    sql = "INSERT IGNORE INTO users (uid, name) VALUES (%s, %s)"
    cursor.execute(sql, (uid, name))