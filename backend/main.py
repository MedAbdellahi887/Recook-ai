"""API ReCook AI : expose le chatbot Groq de app.py pour le frontend React.
Lancer : GROQ_API_KEY=... uvicorn main:app --reload --port 8000"""
import json
import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from groq import Groq, RateLimitError
from pydantic import BaseModel

from prompt import construire_system_prompt

TEXT_MODEL = os.getenv("TEXT_MODEL", "openai/gpt-oss-120b")
VISION_MODEL = os.getenv("VISION_MODEL", "qwen/qwen3.8-27b")

app = FastAPI(title="ReCook AI API")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(","),
                   allow_methods=["*"], allow_headers=["*"])


class Msg(BaseModel):
    role: str
    content: str = ""
    image: str | None = None


class Prefs(BaseModel):
    langue: str = "Français"
    regime: str = "Aucun (tout)"
    tempsMax: int = 30
    ustensiles: list[str] = []


class ChatRequest(BaseModel):
    messages: list[Msg]
    settings: Prefs = Prefs()


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/chat")
def chat(req: ChatRequest):
    key = os.getenv("GROQ_API_KEY", "").strip()
    if not key:
        raise HTTPException(500, "GROQ_API_KEY manquante côté serveur")
    if not req.messages or req.messages[-1].role != "user":
        raise HTTPException(400, "Le dernier message doit venir de l'utilisateur")

    p = req.settings
    msgs = [{"role": "system", "content": construire_system_prompt(p.langue, p.regime, p.tempsMax, p.ustensiles)}]
    last = req.messages[-1]
    for m in req.messages[:-1]:
        if m.role in ("user", "assistant") and m.content:
            msgs.append({"role": m.role, "content": m.content})
    if last.image:  # seule la dernière photo est envoyée au modèle de vision
        text = last.content or "Voici une photo de mes ingrédients, propose-moi une recette."
        msgs.append({"role": "user", "content": [{"type": "text", "text": text}, {"type": "image_url", "image_url": {"url": last.image}}]})
    else:
        msgs.append({"role": "user", "content": last.content})

    try:
        r = Groq(api_key=key).chat.completions.create(
            messages=msgs, model=VISION_MODEL if last.image else TEXT_MODEL,
            max_tokens=1200, temperature=0.2, response_format={"type": "json_object"})
        raw = r.choices[0].message.content or ""
    except RateLimitError as e:
        raise HTTPException(429, f"Limite de requêtes atteinte : {e}")
    except Exception as e:
        raise HTTPException(502, f"Erreur du modèle : {e}")

    try:
        data = json.loads(raw)
        if not isinstance(data, dict):
            raise ValueError
    except ValueError:
        data = {"type": "text", "content": raw}
    return {"reply": data}
