from fastapi import FastAPI,Request
from fastapi.responses import JSONResponse
from app.game import GameError
from contextlib import asynccontextmanager
from sqlmodel import SQLModel,Session
from app.db import create_engine,engine,get_session
from app.routers import auth,games,leaderboard
from app.models import User,Match
from app import models,results
from app.sessdep import sessiondp
from fastapi.staticfiles import StaticFiles
@asynccontextmanager
async def lifespan(app:FastAPI):
    # create_engine()
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        results.rebuild_leaderboard(session)

    yield



app=FastAPI(title="Tic Tac Toe",lifespan=lifespan)

@app.exception_handler(GameError)
def game_error(request:Request,error:GameError):
    return JSONResponse(status_code=400,content={"detail":str(error)})




app.include_router(auth.router)
app.include_router(games.router)
app.include_router(leaderboard.router)

@app.get("/health")
def health():
    return {"status":"ok"}

app.mount("/",StaticFiles(directory="app/static",html=True),name="static")
