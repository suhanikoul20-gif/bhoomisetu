"""BhoomiSetu bridge: connects the web app to a Lyzr agent.

The web app works offline with rule-based understanding. Run this small
service to let the agent also use a Lyzr agent for requests the rules miss
and for free-form questions. The Lyzr API key never reaches the browser.

    pip install -r requirements.txt
    export LYZR_API_KEY=...        # from Lyzr Studio
    export LYZR_AGENT_ID=...       # the agent set up with docs/LYZR_AGENT.md
    uvicorn main:app --port 8000

Then open the app, click Settings, and paste http://localhost:8000
"""
import os

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

LYZR_URL = os.getenv("LYZR_URL", "https://agent-prod.studio.lyzr.ai/v3/inference/chat/")
API_KEY = os.getenv("LYZR_API_KEY", "")
AGENT_ID = os.getenv("LYZR_AGENT_ID", "")
USER_ID = os.getenv("LYZR_USER_ID", "bhoomisetu-demo")
ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "*").split(",") if o.strip()]

app = FastAPI(title="BhoomiSetu bridge", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class ChatIn(BaseModel):
    session_id: str = Field(..., min_length=1, max_length=100)
    message: str = Field(..., min_length=1, max_length=4000)


@app.get("/health")
def health() -> dict:
    return {"ok": True, "lyzr_configured": bool(API_KEY and AGENT_ID)}


@app.post("/api/agent/chat")
async def chat(body: ChatIn) -> dict:
    if not (API_KEY and AGENT_ID):
        raise HTTPException(status_code=503, detail="Set LYZR_API_KEY and LYZR_AGENT_ID on the server.")
    payload = {
        "user_id": USER_ID,
        "agent_id": AGENT_ID,
        "session_id": f"{AGENT_ID}-{body.session_id}",
        "message": body.message,
    }
    headers = {"x-api-key": API_KEY, "Content-Type": "application/json"}
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            res = await client.post(LYZR_URL, json=payload, headers=headers)
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail=f"Could not reach Lyzr: {exc}") from exc
    if res.status_code >= 400:
        raise HTTPException(status_code=502, detail=f"Lyzr returned HTTP {res.status_code}")
    data = res.json()
    text = data.get("response") or data.get("message") or data.get("output") or ""
    return {"response": text}
