from pydantic import BaseModel,Field

class Register(BaseModel):
    username:str=Field(min_length=3,max_length=20,pattern=r"^[A-Za-z0-9_]+$")
    password:str=Field(min_length=8,max_length=64)

class login(BaseModel):
    username:str
    password:str

class move(BaseModel):
    cell:int=Field(ge=0,le=8)
