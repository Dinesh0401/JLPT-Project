"""Application settings loaded from environment variables."""

from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # Database (SQLite for local development)
    database_url: str = "sqlite:///data/japanese_learning.db"

    # Security
    secret_key: str = "change-me-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440  # 24 hours

    # AI APIs
    openai_api_key: str = ""
    anthropic_api_key: str = ""
    groq_api_key: str = ""

    # Supabase (mobile voice agent JWT verification)
    supabase_jwt_secret: str = ""
    supabase_jwt_audience: str = "authenticated"

    # Ollama (local LLM)
    ollama_url: str = "http://localhost:11434"
    ollama_model_large: str = "qwen2.5:7b-instruct"
    ollama_model_small: str = "qwen2.5:3b"

    # Which provider the conversation chain uses.
    # "ollama"  : always local Ollama (recommended for free dev)
    # "auto"    : try cloud keys (groq → anthropic → openai), fall back to Ollama
    # "openai"  : OpenAI only
    # "anthropic": Anthropic only
    # "groq"    : Groq only
    llm_provider: str = "ollama"

    # VOICEVOX (Japanese TTS) — install natively from https://voicevox.hiroshiba.jp/
    voicevox_url: str = "http://localhost:50021"

    # Audio storage
    audio_storage: str = "local"  # "local" or "s3"
    aws_access_key_id: str = ""
    aws_secret_access_key: str = ""
    aws_s3_bucket: str = ""
    aws_region: str = "us-east-1"

    # App
    environment: str = "development"

    class Config:
        env_file = ".env"
        case_sensitive = False
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
