WIN_LINES=[(0,1,2),(3,4,5),(6,7,8),
           (0,3,6),(1,4,7),(2,5,8),
           (0,4,8),(2,4,6)
           ]


class GameError(Exception):
    pass

def new_game(code,user_id,username):

    return {
        "code":code,
        "board":[""]*9,
        "x_id":user_id,
        "x_name":username,
        "o_id":None,
        "o_name":None,
        "turn":"X",
        "status":"waiting",
        "winner":None
    }

def mark_of(game,user_id):
    if user_id==game["x_id"]:
        return "X"
    if user_id==game["o_id"]:
        return "O"
    return None

def join_game(game,user_id,username):
    if user_id==game["x_id"]:
        raise GameError("You can't join youre own game")

    if game["o_id"] is not None:
        raise GameError("The game is already full")
    game["o_id"]=user_id
    game["o_name"]=username
    game["status"]="playing"



def check_winner(board):
    for a,b,c in WIN_LINES:
        if board[a]!="":
            if board[a]==board[b]==board[c]:
                return board[a]
    if "" not in board:
        return "draw"
    return None


def make_move(game,userid,cell):
    mark=mark_of(game,userid)
    if mark is None:
        raise GameError("This isnot youre game")
    if game["status"] !="playing":
        raise GameError("The game is not in progress")
    if game["turn"]!=mark:
        raise GameError("Its not youre turn")
    if game["board"][cell]!="":
        raise GameError("That box is taken")

    game["board"][cell]=mark

    winner=check_winner(game["board"])

    if winner:
        game["status"]="finished"
        game["winner"]=winner
    else:
        game["turn"]="O" if mark=="X" else "X"



def rematch(game,userid):
    if mark_of(game,userid) is None:
        raise GameError("You are not in this game")
    if game["status"] == "playing":
        return
    if game["status"] != "finished":
        raise GameError("The game is not finished")
    game["o_id"],game["x_id"]=game["x_id"],game["o_id"]
    game["x_name"],game["o_name"]=game["o_name"],game["x_name"]
    game["board"]=[""]*9
    game["turn"]="X"
    game["status"]="playing"
    game["winner"]=None
    











            