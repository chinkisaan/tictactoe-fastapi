import os

DATABASE_URL=  os.getenv("DATABASE_URL",
                    "postgresql+psycopg://ttt:ttt@localhost:5432/ttt")

REDIS_URL=  os.getenv("REDIS_URL","redis://localhost:6379/0")


