from sqlmodel import Session,SQLModel,select
from app.models import Match,User
from app.redis import r
from app.sessdep import sessiondp

def record(session:sessiondp,game:dict):
    winner_id,winner_name=None,None

    if game["winner"]=="X":
        winner_id,winner_name=game["x_id"],game["x_name"]
    elif game["winner"]=="O":
        winner_id,winner_name=game["o_id"],game["o_name"]
    
    session.add(Match(x_id=game["x_id"],o_id=game["o_id"],winner_id=winner_id))
    session.commit()

    if winner_name:
        r.zincrby("leaderboard",1,winner_name)

def rebuild_leaderboard(session:sessiondp):
    r.delete("leaderboard")
    statement=select(User.username).join(Match,Match.winner_id==User.id)

    for username in session.exec(statement).all():
        r.zincrby("leaderboard",1,username)


