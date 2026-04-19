import mysql.connector

try:
    conn = mysql.connector.connect(
        host="127.0.0.1",
        user="root",
        password="",   # keep empty for now
        database="identity_arena"
    )

    print("Connected to MySQL ✅")

    conn.close()

except Exception as e:
    print("Error:", e)
    