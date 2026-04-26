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

OLLAMA_URL = f"{settings.ollama_url.rstrip('/')}/api/generate"
OLLAMA_MODEL = settings.ollama_model_large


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
    async with httpx.AsyncClient(timeout=180) as client:
        response = await client.post(OLLAMA_URL, json={
            "model": OLLAMA_MODEL,
            "prompt": prompt,
            "stream": False,
            "options": {"num_gpu": 0},  # force CPU — see CLAUDE.md "Known rough edges"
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
    history_ctx = "\n".join(f"{m['role']}: {m['content']}" for m in (history or [])[-6:])
    cloud_user = f"{history_ctx}\nUser: {user_input}"
    cloud_sys = _cloud_system(level, topic)
    try:
        provider = (settings.llm_provider or "ollama").lower()
        if provider == "ollama":
            return await _call_ollama(_ollama_prompt(user_input, level, topic, history))
        if provider == "groq":
            return await _call_groq(cloud_sys, cloud_user)
        if provider == "anthropic":
            return await _call_anthropic(cloud_sys, cloud_user)
        if provider == "openai":
            return await _call_openai(cloud_sys, cloud_user)
        # provider == "auto": cascade
        if settings.groq_api_key:
            return await _call_groq(cloud_sys, cloud_user)
        if settings.anthropic_api_key:
            return await _call_anthropic(cloud_sys, cloud_user)
        if settings.openai_api_key:
            return await _call_openai(cloud_sys, cloud_user)
        return await _call_ollama(_ollama_prompt(user_input, level, topic, history))
    except Exception as e:
        print(f"[AI Error] {e!r}")
        return fallback


# ---- Streaming sensei (added for voice agent) ----

from pathlib import Path as _Path

_SENSEI_PROMPT_PATH = _Path(__file__).parent / "prompts" / "sensei_system_prompt.md"


def _sensei_system(level: str, personality: str) -> str:
    desc = {
        "kawaii": "cheerful, encouraging, uses lots of positive emojis (in Tanglish only)",
        "strict": "firm but fair, corrects every mistake, concise",
        "shiba": "playful mascot who barks encouragement, keeps sentences very short",
    }.get(personality, "friendly and encouraging")
    template = _SENSEI_PROMPT_PATH.read_text(encoding="utf-8")
    return (template
            .replace("{level}", level)
            .replace("{personality_desc}", desc)
            .replace("{personality}", personality))


async def stream_chat_sensei(
    user_text: str,
    level: str = "N4",
    personality: str = "kawaii",
    history: Optional[List] = None,
) -> dict:
    """
    Non-streaming wrapper that returns the parsed sensei reply.
    Ollama-first. Cloud fallback reuses _call_anthropic / _call_openai / _call_groq.
    Returns: {"jp","reading","tanglish","correction"}.
    """
    history_ctx = ""
    if history:
        for m in history[-6:]:
            history_ctx += f"{m['role']}: {m['content']}\n"
    system = _sensei_system(level, personality)
    user_message = f"{history_ctx}Student: {user_text}"

    fallback = {
        "jp": "ごめん、もう一度言って。",
        "reading": "ごめん、もういちどいって。",
        "tanglish": "Sensei konjam busy, innum oru vaati sollunga!",
        "correction": None,
    }
    try:
        provider = (settings.llm_provider or "ollama").lower()
        if provider == "ollama":
            raw = await _call_ollama(f"{system}\n\n{user_message}\nJSON:")
        elif provider == "groq":
            raw = await _call_groq(system, user_message)
        elif provider == "anthropic":
            raw = await _call_anthropic(system, user_message)
        elif provider == "openai":
            raw = await _call_openai(system, user_message)
        else:  # "auto"
            if settings.groq_api_key:
                raw = await _call_groq(system, user_message)
            elif settings.anthropic_api_key:
                raw = await _call_anthropic(system, user_message)
            elif settings.openai_api_key:
                raw = await _call_openai(system, user_message)
            else:
                raw = await _call_ollama(f"{system}\n\n{user_message}\nJSON:")
        return {
            "jp": raw.get("jp", ""),
            "reading": raw.get("reading", ""),
            "tanglish": raw.get("tanglish", ""),
            "correction": raw.get("correction"),
        }
    except Exception as e:
        print(f"[stream_chat_sensei] fallback: {e!r}")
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
