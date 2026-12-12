from fastapi import FastAPI

app=FastAPI(title="Tic Tac Toe")

@app.get("/health")
def health():
    return {"status":"ok"}
