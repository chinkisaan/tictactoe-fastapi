from fastapi import FastAPI
from contextlib import asynccontextmanager
from sqlmodel import SQLModel
from app.db import create_engine,engine
from app.routers.auth import router
from app.models import User,Match
@asynccontextmanager
async def lifespan(app:FastAPI):
    # create_engine()
    SQLModel.metadata.create_all(engine)

    yield



app=FastAPI(title="Tic Tac Toe",lifespan=lifespan)
app.include_router(router)

@app.get("/health")
def health():
    return {"status":"ok"}
