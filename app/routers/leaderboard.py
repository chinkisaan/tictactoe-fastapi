from fastapi import APIRouter
from sqlmodel import or_,select
from app.sessdep import current_user,sessiondp
from app.models import Match
from app.redis import r

router=APIRouter(tags=["stats"])


@router.get("/leaderboard")
def leaderboard():
    top=r.zrange("leaderboard",0,9,desc=True,withscores=True)

    return [{"username":name,"wins":int(score)} for name,score in top]

@router.get("/me/stats")
def my_stats(user:current_user,session:sessiondp):
    stmt=select(Match).where(or_(Match.x_id==user.id,Match.o_id==user.id))

    data=session.exec(stmt).all()
    wins=sum(1 for m in data if m.winner_id==user.id)
    draws=sum(1 for m in data if m.winner_id==None)
    return {"wins":wins,"draws":draws,"losses":len(data)-wins-draws}