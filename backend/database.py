import os
import re
from urllib.parse import urlparse, parse_qs, urlencode, urlunparse
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.environ.get("DATA_DIR") or os.environ.get("RENDER_DISK_PATH") or BASE_DIR
os.makedirs(DATA_DIR, exist_ok=True)


def normalize_database_url(raw_url: str) -> str:
    url = raw_url.strip()
    if url.lower().startswith("export "):
        url = url[7:].strip()
    if url.upper().startswith("DATABASE_URL="):
        url = url.split("=", 1)[1].strip()
    if url.lower().startswith("psql "):
        url = url[5:].strip()
    url = url.strip("'\"")
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql://", 1)

    # Remove channel_binding param which can fail on some libpq/SSL runtimes
    if url.startswith("postgresql"):
        parsed = urlparse(url)
        if parsed.query:
            qs = parse_qs(parsed.query, keep_blank_values=True)
            qs.pop("channel_binding", None)
            new_query = urlencode(qs, doseq=True)
            url = urlunparse(parsed._replace(query=new_query))
    return url


env_db_url = os.environ.get("DATABASE_URL", "")
cleaned_db_url = normalize_database_url(env_db_url) if env_db_url.strip() else ""
if cleaned_db_url:
    DATABASE_URL = cleaned_db_url
else:
    DATABASE_URL = f"sqlite:///{os.path.join(DATA_DIR, 'vasthralok.db')}"

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(
    DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True,
    pool_recycle=300,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
