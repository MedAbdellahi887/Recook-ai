"""Point d'entrée Vercel : expose l'API FastAPI du dossier backend/ sous /api/*."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from main import app  # noqa: E402,F401
