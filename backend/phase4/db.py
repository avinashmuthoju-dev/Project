from backend.database.mysql_client import get_mysql_connection

def set_offline(uid):
    conn=get_mysql_connection()
    cursor=conn.cursor()
    cursor.execute("UPDATE users SET is_online=FALSE WHERE uid=%s",(uid,))
    conn.commit()
    cursor.close()
    conn.close()

def get_elo(uid):
    conn=get_mysql_connection()
    cursor=conn.cursor()
    cursor.execute("SELECT elo_rating FROM users WHERE uid=%s",(uid,))
    result=cursor.fetchone()
    cursor.close()
    conn.close()
    return result[0] if result else 1200

def update_elo(uid,new_rating):
    conn=get_mysql_connection()
    cursor=conn.cursor()
    cursor.execute("UPDATE users SET elo_rating=%s WHERE uid=%s",(new_rating,uid))
    conn.commit()
    cursor.close()
    conn.close()

def get_leaderboard():
    conn=get_mysql_connection()
    cursor=conn.cursor(dictionary=True)
    cursor.execute("SELECT uid,name,elo_rating FROM users ORDER BY elo_rating DESC")
    rows=cursor.fetchall()
    cursor.close()
    conn.close()
    return rows
