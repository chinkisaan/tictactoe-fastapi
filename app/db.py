from sqlmodel import Session,create_engine,SQLModel
from app.config import DATABASE_URL

engine= create_engine(DATABASE_URL)

def get_session():
    with Session(engine) as session:
        yield session

def create_table():
    SQLModel.metadata.create_all(engine)

