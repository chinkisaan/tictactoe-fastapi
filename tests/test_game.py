import pytest
from app.game import GameError, new_game,join_game,check_winner,make_move,rematch


def test_start():
    game=new_game(1234,1111,"Rohan")
    join_game(game,2222,"Chinki")
    assert game =={
        "code":1234,
        "board":[""]*9,
        "x_id":1111,
        "x_name":"Rohan",
        "o_id":2222,
        "o_name":"Chinki",
        "turn":"X",
        "status":"playing",
        "winner":None
    }

def test_check_winner():
    board1=[
        "X","X","X","O","","O","O","","O"
    ]

    board2=[
        "X","O","X","O","X","O","O","X","O"
    ]
    board3=[
            "X","","","","X","","","","X"
        ]
    board4=[
            "O","","","","O","","","","O"
        ]
    assert check_winner(board1)=="X"
    assert check_winner(board2)=="draw"
    assert check_winner(board3)=="X"
    assert check_winner(board4)=="O"


def test_rematch():
    game = new_game("ABC123", 1, "asha")
    join_game(game, 2, "ravi")
    game["status"]="finished"

    rematch(game,1)
    assert game["status"]=="playing"
    