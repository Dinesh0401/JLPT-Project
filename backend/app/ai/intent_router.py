"""
Lightweight intent classifier. Uses Ollama by default.
"""
from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Dict, Union

import httpx

from app.config import get_settings

ALLOWED_INTENTS = {
    "conversation",
    "grammar_question",
    "jlpt_quiz",
    "pronunciation_help",
    "out_of_scope",
}

_PROMPT_PATH = Path(__file__).parent / "prompts" / "intent_router_prompt.md"
_SYSTEM_PROMPT: str = _PROMPT_PATH.read_text(encoding="utf-8")


def _ollama_endpoint() -> str:
    return f"{get_settings().ollama_url.rstrip('/')}/api/generate"


def _ollama_small_model() -> str:
    return get_settings().ollama_model_small


async def classify_intent(user_text: str) -> Dict[str, Union[str, float]]:
    try:
        provider = (get_settings().llm_provider or "ollama").lower()
        if provider == "groq" and get_settings().groq_api_key:
            raw = await _groq_classify(user_text)
        else:
            raw = await _llm_classify(user_text)
        intent = raw.get("intent")
        conf = float(raw.get("confidence", 0.0))
        if intent not in ALLOWED_INTENTS:
            return {"intent": "conversation", "confidence": max(conf, 0.3)}
        return {"intent": intent, "confidence": conf}
    except Exception as e:
        print(f"[intent_router] fallback due to: {e!r}")
        return {"intent": "conversation", "confidence": 0.0}


async def _groq_classify(user_text: str) -> Dict:
    """Fast classification via Groq's free Llama 3.3 70B."""
    settings = get_settings()
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={"Authorization": f"Bearer {settings.groq_api_key}"},
            json={
                "model": "llama-3.3-70b-versatile",
                "messages": [
                    {"role": "system", "content": _SYSTEM_PROMPT},
                    {"role": "user", "content": f"Utterance: {user_text}"},
                ],
                "response_format": {"type": "json_object"},
                "temperature": 0,
                "max_tokens": 60,
            },
        )
        r.raise_for_status()
        content = r.json()["choices"][0]["message"]["content"]
        match = re.search(r"\{.*\}", content, re.DOTALL)
        if not match:
            raise ValueError("no JSON in Groq response")
        return json.loads(match.group())


async def _llm_classify(user_text: str) -> Dict:
    prompt = f"{_SYSTEM_PROMPT}\n\nUtterance: {user_text}\nJSON:"
    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.post(_ollama_endpoint(), json={
            "model": _ollama_small_model(),
            "prompt": prompt,
            "stream": False,
            "format": "json",
            "options": {"num_gpu": 0},  # force CPU — see CLAUDE.md "Known rough edges"
        })
        r.raise_for_status()
        raw = r.json().get("response", "")
        match = re.search(r"\{.*\}", raw, re.DOTALL)
        if not match:
            raise ValueError("no JSON in LLM response")
        return json.loads(match.group())
