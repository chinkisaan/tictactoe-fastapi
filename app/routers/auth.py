from fastapi import APIRouter,HTTPException
from sqlmodel import select
from app.schemas import Register,login
from app.sessdep import sessiondp,current_user,tokenDp
from app.models import Match,User
from app.security import hash_password,pass_verify
import secrets
from app.redis import r

router=APIRouter(prefix="/auth",tags=["auth"])

@router.post("/register",status_code=201)
def register(data:Register,session:sessiondp):
    taken=session.exec(select(User).where(User.username==data.username)).first()
    if taken:
        raise HTTPException(409,"username is already taken")
    user =User(username=data.username,password_hash=hash_password(data.password))
    session.add(user)
    session.commit()
    return {"username":data.username}

@router.post("/login")
def login(data:login,session:sessiondp):
    user =session.exec(select(User).where(User.username==data.username)).first()
    if not user or not pass_verify(data.password,user.password_hash):
        raise HTTPException(401,"Wrong username or password")
    token=secrets.token_urlsafe(32)
    r.set(f"session:{token}",user.id,86400)
    return {"token":token,"username":user.username}

@router.get("/me")
def me(user:current_user):
    return {"username":user.username}

@router.post("/logout",status_code=204)
def logout(token:tokenDp):
    r.delete(f"session:{token.credentials}")