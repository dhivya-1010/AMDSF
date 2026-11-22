import sys
from pathlib import Path

# Add backend directory to sys.path so app module is discoverable from repository root
backend_dir = Path(__file__).resolve().parent / "backend"
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.main import app

# Export app for uvicorn runner (e.g. uvicorn main:app --reload)
__all__ = ["app"]

