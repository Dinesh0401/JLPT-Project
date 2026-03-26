"""SQLAlchemy database session management."""

import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.config import get_settings

settings = get_settings()

# Use SQLite for local development (no PostgreSQL needed)
if settings.database_url.startswith("postgresql"):
    # Try PostgreSQL, fallback to SQLite if connection fails
    try:
        db_url = settings.database_url.replace("postgresql://", "postgresql+psycopg://")
        db_url = db_url.replace("postgresql+asyncpg://", "postgresql+psycopg://")
        engine = create_engine(
            db_url,
            pool_pre_ping=True,
            pool_size=10,
            max_overflow=20,
        )
        # Test connection
        with engine.connect() as conn:
            pass
    except Exception:
        # Fallback to SQLite
        os.makedirs("data", exist_ok=True)
        db_url = "sqlite:///data/japanese_learning.db"
        engine = create_engine(db_url, connect_args={"check_same_thread": False})
else:
    db_url = settings.database_url
    if db_url.startswith("sqlite"):
        engine = create_engine(db_url, connect_args={"check_same_thread": False})
    else:
        engine = create_engine(db_url)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    """Dependency to get a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
