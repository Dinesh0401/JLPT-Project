import pytest
from unittest.mock import AsyncMock, patch
from app.ai.intent_router import classify_intent, ALLOWED_INTENTS


@pytest.mark.asyncio
async def test_classify_intent_returns_valid_intent():
    with patch("app.ai.intent_router._llm_classify",
               new=AsyncMock(return_value={"intent": "conversation", "confidence": 0.9})):
        result = await classify_intent("こんにちは")
        assert result["intent"] == "conversation"
        assert 0.0 <= result["confidence"] <= 1.0


@pytest.mark.asyncio
async def test_classify_intent_falls_back_on_invalid():
    with patch("app.ai.intent_router._llm_classify",
               new=AsyncMock(return_value={"intent": "foo", "confidence": 0.4})):
        result = await classify_intent("???")
        assert result["intent"] == "conversation"


@pytest.mark.asyncio
async def test_classify_intent_handles_llm_failure():
    with patch("app.ai.intent_router._llm_classify",
               new=AsyncMock(side_effect=RuntimeError("boom"))):
        result = await classify_intent("test")
        assert result["intent"] == "conversation"
        assert result["confidence"] == 0.0


def test_allowed_intents_list():
    assert "conversation" in ALLOWED_INTENTS
    assert "grammar_question" in ALLOWED_INTENTS
    assert "jlpt_quiz" in ALLOWED_INTENTS
    assert "pronunciation_help" in ALLOWED_INTENTS
    assert "out_of_scope" in ALLOWED_INTENTS
