import os
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

YDC_API_KEY = os.getenv("YDC_API_KEY")
YDC_AGENT_API_KEY = os.getenv("YDC_AGENT_API_KEY")
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY")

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
    if missing:
        raise RuntimeError(f"Missing required environment variables: {', '.join(missing)}")
