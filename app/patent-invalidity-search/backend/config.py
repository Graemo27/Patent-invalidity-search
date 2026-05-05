import os
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

YDC_API_KEY = os.getenv("YDC_API_KEY")
YDC_AGENT_API_KEY = os.getenv("YDC_AGENT_API_KEY")
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY")
MISTRAL_API_KEY = os.getenv("MISTRAL_API_KEY")
APP_ACCESS_PASSWORD = os.getenv("APP_ACCESS_PASSWORD")
APP_ACCESS_PASSWORD_HASH = os.getenv("APP_ACCESS_PASSWORD_HASH")
APP_SESSION_SECRET = os.getenv("APP_SESSION_SECRET")
APP_SESSION_COOKIE_NAME = os.getenv("APP_SESSION_COOKIE_NAME", "priorart_access")
APP_SESSION_TTL_SECONDS = int(os.getenv("APP_SESSION_TTL_SECONDS", str(60 * 60 * 24)))
APP_COOKIE_SAMESITE = os.getenv("APP_COOKIE_SAMESITE", "lax").lower()
APP_COOKIE_SECURE = os.getenv("APP_COOKIE_SECURE", "auto").lower()
APP_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "APP_ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


def validate_env():
    missing = []
    if not YDC_API_KEY:
        missing.append("YDC_API_KEY")
    if not YDC_AGENT_API_KEY:
        missing.append("YDC_AGENT_API_KEY")
    if not ANTHROPIC_API_KEY:
        missing.append("ANTHROPIC_API_KEY")
    if not APP_ACCESS_PASSWORD and not APP_ACCESS_PASSWORD_HASH:
        missing.append("APP_ACCESS_PASSWORD or APP_ACCESS_PASSWORD_HASH")
    if not APP_SESSION_SECRET:
        missing.append("APP_SESSION_SECRET")
    if missing:
        raise RuntimeError(f"Missing required environment variables: {', '.join(missing)}")
