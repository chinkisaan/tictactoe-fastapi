from typing import Annotated
from fastapi import Depends,HTTPException
from app.db import get_session
from sqlmodel import Session
from fastapi.security import HTTPBearer,HTTPAuthorizationCredentials
from app.models import User


sessiondp= Annotated[Session,Depends(get_session)]

from app.redis import r

bearer=HTTPBearer()

tokenDp=Annotated[HTTPAuthorizationCredentials,Depends(bearer)]

def get_current_user(token:tokenDp,session:sessiondp)->User:
    user_id=r.get(f"session:{token.credentials}")
    if user_id is None:
        raise HTTPException(401,"Plz login again")
    user=session.get(User,user_id)
    if user is None:
        raise HTTPException(401,"Plz login again")
    return user

current_user=Annotated[User,Depends(get_current_user)]
