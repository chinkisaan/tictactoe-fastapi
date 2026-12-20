from fastapi import APIRouter,HTTPException
from app import store,results
from app.sessdep import current_user,sessiondp
from app.game import join_game,make_move,mark_of,rematch
from app.schemas import  move


router=APIRouter(prefix="/games",tags=["games"])

@router.post("",status_code=201)
def create(user:current_user):
    return store.create(user.id,user.username)

@router.post("/{code}/join")
def join(code:str,user:current_user):
    code=code.upper()
    with store.lock(code):
        game=store.load(code)
        join_game(game,user.id,user.username)
        store.save(game)
    return game

@router.get("/{code}")
def state(code:str,user:current_user):
    game=store.load(code.upper())

    if(mark_of(game,user.id) is None):
        raise HTTPException(403,"You are not in this game")
    return game

@router.post("/{code}/moves")
def move(code:str,data:move,user:current_user,session:sessiondp):
    code=code.upper()
    with store.lock(code):
        game=store.load(code)
        make_move(game,user.id,data.cell)
        store.save(game)
        if game["status"]=="finished":
            results.record(session,game)
        
        if game["status"] == "finished":
            results.record(session, game)
    return game

@router.post("/{code}/rematch")
def play_again(code:str,user:current_user):
    code=code.upper()
    with store.lock(code):
        game=store.load(code)
        rematch(game,user.id)
        store.save(game)
    return game





    
