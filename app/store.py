import json
import string
import secrets
from fastapi import HTTPException
from app.game import new_game
from app.redis import r

ALPHABET=string.ascii_uppercase+string.digits
ONE_HOUR=3600

def lock(code):
    return r.lock(f"lock:game:{code}",timeout=5,blocking_timeout=2)
# saves in redis key as code value as game
def save(game):
    r.set(f"game:{game["code"]}",json.dumps(game),ex=ONE_HOUR)
# gets from redis when given key it gets game
def load(code):
    text=r.get(f"game:{code}")
    if text is None:
        raise HTTPException(404,"No game with that code")
    return json.loads(text)


def create(user_id,username):
    while True:
        code="".join(secrets.choice(ALPHABET) for _ in range(6))
        game=new_game(code,user_id,username)

        if r.set(f"game:{code}",json.dumps(game),ex=ONE_HOUR,nx=True):
            return game


