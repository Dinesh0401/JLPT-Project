"""
AI Conversation Service — uses local Ollama (Llama) by default.
Falls back to Anthropic or OpenAI if API keys are configured.
"""

import asyncio
import json
import re
import httpx
from typing import Optional, List

from app.config import get_settings

settings = get_settings()

OLLAMA_URL = "http://localhost:11434/api/generate"
OLLAMA_MODEL = "qwen2.5:7b"


def _clean_json(raw: str) -> dict:
    raw = re.sub(r"^```json\s*|\s*```$", "", raw.strip(), flags=re.MULTILINE).strip()
    match = re.search(r'\{.*\}', raw, re.DOTALL)
    if match:
        try:
            return json.loads(match.group())
        except json.JSONDecodeError as e:
            raise ValueError(f"Invalid JSON in response: {e}")
    raise ValueError("No JSON found in response")


async def _call_ollama(prompt: str) -> dict:
    async with httpx.AsyncClient(timeout=120) as client:
        response = await client.post(OLLAMA_URL, json={
            "model": OLLAMA_MODEL,
            "prompt": prompt,
            "stream": False,
        })
        response.raise_for_status()
        raw = response.json().get("response", "")
        return _clean_json(raw)


async def _call_anthropic(system: str, user_message: str) -> dict:
    import anthropic
    def _sync_call():
        client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
        response = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=1000,
            system=system,
            messages=[{"role": "user", "content": user_message}],
        )
        return response.content[0].text
    raw = await asyncio.to_thread(_sync_call)
    return _clean_json(raw)


async def _call_openai(system: str, user_message: str) -> dict:
    from openai import OpenAI
    def _sync_call():
        client = OpenAI(api_key=settings.openai_api_key)
        response = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": user_message},
            ],
            response_format={"type": "json_object"},
        )
        return response.choices[0].message.content
    raw = await asyncio.to_thread(_sync_call)
    return json.loads(raw)


async def _call_groq(system: str, user_message: str) -> dict:
    from openai import OpenAI
    def _sync_call():
        client = OpenAI(
            api_key=settings.groq_api_key,
            base_url="https://api.groq.com/openai/v1"
        )
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": user_message},
            ],
            response_format={"type": "json_object"},
        )
        return response.choices[0].message.content
    raw = await asyncio.to_thread(_sync_call)
    return json.loads(raw)


def _ollama_prompt(user_input: str, level: str, topic: Optional[str], history: Optional[List]) -> str:
    topic_ctx = f" Topic/scenario: {topic}." if topic else ""
    history_ctx = ""
    if history:
        for m in history[-4:]:
            history_ctx += f"{m['role']}: {m['content']}\n"
    return f"""You are Sensei, a friendly Japanese language tutor. Student JLPT level: {level}.{topic_ctx}

{history_ctx}Student says: {user_input}

Respond ONLY with valid JSON (no explanation, no markdown):
{{"jp": "Japanese reply with romaji in parentheses", "en": "English translation", "tanglish": "Fun Tamil+English mix explanation for Tamil speakers", "vocab_highlights": [{{"word": "word", "reading": "reading", "meaning": "meaning"}}], "grammar_notes": ["grammar tip"]}}"""


def _cloud_system(level: str, topic: Optional[str]) -> str:
    topic_ctx = f" Current topic: {topic}." if topic else ""
    return f"""You are Sensei, a Japanese language tutor. Student level: JLPT {level}.{topic_ctx}
Respond ONLY with JSON: {{"jp":"...","en":"...","tanglish":"...","vocab_highlights":[],"grammar_notes":[]}}"""


async def generate_conversation_reply(
    user_input: str,
    level: str = "N4",
    topic: Optional[str] = None,
    history: Optional[List] = None,
) -> dict:
    fallback = {
        "jp": "もう一度お願いします。(Mō ichido onegaishimasu.)",
        "en": "Please try again.",
        "tanglish": "Oru nimbam wait pannunga, system busy-ah irukku!",
        "vocab_highlights": [],
        "grammar_notes": [],
    }
    try:
        if settings.groq_api_key:
            history_ctx = "\n".join(f"{m['role']}: {m['content']}" for m in (history or [])[-6:])
            return await _call_groq(_cloud_system(level, topic), f"{history_ctx}\nUser: {user_input}")
        elif settings.anthropic_api_key:
            history_ctx = "\n".join(f"{m['role']}: {m['content']}" for m in (history or [])[-6:])
            return await _call_anthropic(_cloud_system(level, topic), f"{history_ctx}\nUser: {user_input}")
        elif settings.openai_api_key:
            history_ctx = "\n".join(f"{m['role']}: {m['content']}" for m in (history or [])[-6:])
            return await _call_openai(_cloud_system(level, topic), f"{history_ctx}\nUser: {user_input}")
        else:
            return await _call_ollama(_ollama_prompt(user_input, level, topic, history))
    except Exception as e:
        print(f"[AI Error] {e}")
        return fallback


async def generate_keyword_dialogue(
    keywords: str,
    level: str = "N4",
    topic: Optional[str] = None,
) -> dict:
    prompt = f"""Create a short 2-line Japanese dialogue for these keywords: "{keywords}". JLPT level: {level}.

Respond ONLY with valid JSON:
{{"jp": "Japanese dialogue with romaji hints", "en": "English translation", "tanglish": "Tamil+English fun explanation", "vocab_highlights": [{{"word": "w", "reading": "r", "meaning": "m"}}], "grammar_notes": ["note"]}}"""
    try:
        if settings.groq_api_key:
            return await _call_groq(f"You are a Japanese tutor. Level: {level}. Respond only in JSON.", prompt)
        elif settings.anthropic_api_key:
            return await _call_anthropic(f"You are a Japanese tutor. Level: {level}. Respond only in JSON.", prompt)
        elif settings.openai_api_key:
            return await _call_openai(f"You are a Japanese tutor. Level: {level}. Respond only in JSON.", prompt)
        else:
            return await _call_ollama(prompt)
    except Exception as e:
        print(f"[Keyword AI Error] {e}")
        return {
            "jp": f"「{keywords}」について話しましょう！(Hanashimashou!)",
            "en": f"Let's talk about {keywords}!",
            "tanglish": f"{keywords} pathi pesuvalaam!",
            "vocab_highlights": [],
            "grammar_notes": [],
        }
