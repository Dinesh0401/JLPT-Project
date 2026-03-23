"""
AI Question Generation Service — generates JLPT style questions using LLM.
"""

import json
import re
import httpx
from typing import Optional, List, Dict
from app.config import get_settings
from app.models import JLPTLevel, QuestionType

settings = get_settings()

OLLAMA_URL = "http://host.docker.internal:11434/api/generate"
OLLAMA_MODEL = "llama3.2"

def _clean_json(raw: str) -> dict:
    # Handle markdown code blocks
    raw = re.sub(r"^```json\s*|\s*```$", "", raw.strip(), flags=re.MULTILINE).strip()
    # Find the first { and last }
    match = re.search(r'\{.*\}', raw, re.DOTALL)
    if match:
        return json.loads(match.group())
    raise ValueError(f"No JSON found in response: {raw[:100]}...")

async def generate_ai_question(
    level: JLPTLevel,
    type: QuestionType,
    topic: Optional[str] = None
) -> Dict:
    """
    Generates a single JLPT question using AI.
    """
    prompt = f"""You are a JLPT exam creator. Generate a {level.value} level {type.value} question.
Topic/Context: {topic if topic else 'General daily life'}

Return ONLY a JSON object with this exact structure:
{{
  "question": "The Japanese question text with a ___ for the blank if grammar/vocab",
  "question_reading": "The reading of the question in Hiragana/Katakana",
  "option_a": "Option A",
  "option_b": "Option B",
  "option_c": "Option C",
  "option_d": "Option D",
  "correct_answer": "A",
  "explanation": "Brief explanation in English"
}}
The correct_answer must be one of "A", "B", "C", "D".
If it is a vocabulary question, focus on word usage.
If it is a grammar question, focus on particle or conjugation.
"""

    try:
        # Use cloud APIs if available, otherwise Ollama
        if settings.anthropic_api_key:
            import anthropic
            client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
            response = client.messages.create(
                model="claude-3-haiku-20240307",
                max_tokens=500,
                messages=[{"role": "user", "content": prompt}],
            )
            return _clean_json(response.content[0].text)
        elif settings.openai_api_key:
            from openai import OpenAI
            client = OpenAI(api_key=settings.openai_api_key)
            response = client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"},
            )
            return json.loads(response.choices[0].message.content)
        else:
            # Local Ollama
            async with httpx.AsyncClient(timeout=60) as client:
                response = await client.post(OLLAMA_URL, json={
                    "model": OLLAMA_MODEL,
                    "prompt": prompt,
                    "stream": False,
                })
                raw = response.json().get("response", "")
                return _clean_json(raw)
    except Exception as e:
        print(f"AI Generation Error: {e}")
        # Return a fallback question if AI fails
        return {
            "question": "___はどこですか？",
            "question_reading": "___はどこですか？",
            "option_a": "トイレ",
            "option_b": "食べる",
            "option_c": "赤い",
            "option_d": "昨日",
            "correct_answer": "A",
            "explanation": "Fallback question: Where is the toilet?"
        }
