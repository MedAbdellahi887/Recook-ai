"""API ReCook AI : expose le chatbot Groq pour le frontend React.
Lancer : GROQ_API_KEY=... uvicorn main:app --reload --port 8000"""
import json
import os
import threading
import time
from collections import defaultdict, deque
from typing import Literal

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from groq import Groq, RateLimitError
from pydantic import BaseModel, Field, field_validator

from prompt import construire_system_prompt

TEXT_MODEL = os.getenv("TEXT_MODEL", "openai/gpt-oss-120b")
VISION_MODEL = os.getenv("VISION_MODEL", "qwen/qwen3.8-27b")

# Limites (modifiables par variables d'environnement)
MAX_CHARS = 4000                 # caractères par message
MAX_MESSAGES = 40                # messages acceptés dans une requête
HISTORY_KEEP = 12                # messages réellement envoyés au modèle
MAX_IMAGE_CHARS = 2_000_000      # ~1,5 Mo d'image encodée
RATE_PER_MINUTE = int(os.getenv("RATE_PER_MINUTE", "8"))
RATE_PER_DAY = int(os.getenv("RATE_PER_DAY", "150"))
IMAGE_PREFIXES = ("data:image/jpeg;base64,", "data:image/png;base64,", "data:image/webp;base64,")

app = FastAPI(title="ReCook AI API")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(","),
                   allow_methods=["GET", "POST"], allow_headers=["Content-Type"])

_client: Groq | None = None


def groq_client(key: str) -> Groq:
    global _client
    if _client is None or _client.api_key != key:
        _client = Groq(api_key=key)
    return _client


# ---------- Limite de requêtes par visiteur ----------
# En mémoire : chaque instance du serveur compte séparément. Suffisant contre un script
# qui boucle sur l'API ; pour une protection globale, ajouter une règle « Rate limit » au pare-feu Vercel.
_hits: dict[str, deque] = defaultdict(deque)
_lock = threading.Lock()


def client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for", "")
    return (fwd.split(",")[0].strip() or request.headers.get("x-real-ip", "")
            or (request.client.host if request.client else "inconnu"))


def check_rate(ip: str) -> None:
    now = time.time()
    with _lock:
        q = _hits[ip]
        while q and now - q[0] > 86400:
            q.popleft()
        last_minute = sum(1 for t in q if now - t < 60)
        if last_minute >= RATE_PER_MINUTE or len(q) >= RATE_PER_DAY:
            raise HTTPException(429, "too_many_requests_ip")
        q.append(now)
        if len(_hits) > 5000:  # évite que la mémoire grossisse sans fin
            for k in [k for k, v in _hits.items() if not v or now - v[-1] > 86400]:
                del _hits[k]


# ---------- Modèles de données (avec plafonds) ----------
class Msg(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field("", max_length=MAX_CHARS)
    image: str | None = Field(None, max_length=MAX_IMAGE_CHARS)

    @field_validator("image")
    @classmethod
    def only_uploaded_images(cls, v):
        # Uniquement une image envoyée par l'utilisateur (pas d'adresse web externe).
        if v is not None and not v.startswith(IMAGE_PREFIXES):
            raise ValueError("image invalide")
        return v


class Prefs(BaseModel):
    langue: str = Field("Français", max_length=30)
    regime: str = Field("Aucun (tout)", max_length=40)
    tempsMax: int = Field(30, ge=5, le=240)
    ustensiles: list[str] = Field(default_factory=list, max_length=12)

    @field_validator("ustensiles")
    @classmethod
    def short_items(cls, v):
        return [u[:30] for u in v]


class ChatRequest(BaseModel):
    messages: list[Msg] = Field(min_length=1, max_length=MAX_MESSAGES)
    settings: Prefs = Prefs()


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/chat")
def chat(req: ChatRequest, request: Request):
    key = os.getenv("GROQ_API_KEY", "").strip()
    if not key:
        raise HTTPException(500, "GROQ_API_KEY manquante côté serveur")
    if req.messages[-1].role != "user":
        raise HTTPException(400, "Le dernier message doit venir de l'utilisateur")
    check_rate(client_ip(request))

    p = req.settings
    msgs = [{"role": "system", "content": construire_system_prompt(p.langue, p.regime, p.tempsMax, p.ustensiles)}]
    history = req.messages[-HISTORY_KEEP:]
    last = history[-1]
    for m in history[:-1]:
        if m.content:
            msgs.append({"role": m.role, "content": m.content})
    if last.image:  # seule la dernière photo est envoyée au modèle de vision
        text = last.content or "Voici une photo de mes ingrédients, propose-moi une recette."
        msgs.append({"role": "user", "content": [{"type": "text", "text": text}, {"type": "image_url", "image_url": {"url": last.image}}]})
    else:
        msgs.append({"role": "user", "content": last.content})

    try:
        r = groq_client(key).chat.completions.create(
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
