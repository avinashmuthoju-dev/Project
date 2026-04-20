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

def user_exists(uid):
    conn = get_mysql_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT uid FROM users WHERE uid=%s", (uid,))
    result = cursor.fetchone()
    cursor.close()
    conn.close()
    return result is not None

def set_online(uid):
    conn = get_mysql_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE users SET is_online = TRUE WHERE uid=%s", (uid,))
    conn.commit()
    cursor.close()
    conn.close()

def set_offline(uid):
    conn = get_mysql_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE users SET is_online = FALSE WHERE uid=%s", (uid,))
    conn.commit()
    cursor.close()
    conn.close()

def get_user_name(uid):
    conn = get_mysql_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT name FROM users WHERE uid=%s", (uid,))
    result = cursor.fetchone()
    cursor.close()
    conn.close()
    return result[0] if result else uid