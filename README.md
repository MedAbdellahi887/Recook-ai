# ReCook AI

## Frontend (React + Vite)
    npm install
    cp .env.example .env     # VITE_API_URL=http://localhost:8000 (vide = mode démo)
    npm run dev              # http://localhost:5173

## Backend (FastAPI + Groq, même prompt que app.py)
    cd backend && pip install -r requirements.txt
    export GROQ_API_KEY=...   # clé gratuite : console.groq.com
    uvicorn main:app --reload --port 8000

Contrat : POST /api/chat {messages:[{role,content,image?}], settings} -> {reply:{type:"recipe"|"text",...}} ; GET /api/health.
Ton app Streamlit (app.py) reste utilisable séparément.
