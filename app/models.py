from datetime import datetime,timezone
from sqlmodel import SQLModel,Field



class User(SQLModel,table=True):
    # __tablename__="users"

    id:int|None=Field(default=None,primary_key=True)
    username:str=Field(unique=True,index=True)
    password_hash:str


class Match(SQLModel,table=True):
    # __tablename__="matches"

    id:int=Field(default=None,primary_key=True)
    x_id:int=Field(foreign_key="user.id")
    o_id:int=Field(foreign_key="user.id")
    winner_id:int=Field(default=None,foreign_key="user.id")
    played_at:datetime=Field(default_factory=lambda:datetime.now(timezone.utc))

    