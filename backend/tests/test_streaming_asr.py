import numpy as np
import pytest
from app.ai.streaming_asr import StreamingASR


@pytest.mark.asyncio
async def test_streaming_asr_emits_final_on_flush():
    asr = StreamingASR(model_name="tiny", language="ja")
    await asr.start()
    silence = np.zeros(16000, dtype=np.int16).tobytes()
    asr.push_pcm16(silence)
    result = await asr.finalize()
    assert "text" in result
    assert "reading" in result
    assert isinstance(result["text"], str)


@pytest.mark.asyncio
async def test_streaming_asr_reset_clears_buffer():
    asr = StreamingASR(model_name="tiny", language="ja")
    await asr.start()
    asr.push_pcm16(np.zeros(8000, dtype=np.int16).tobytes())
    asr.reset()
    result = await asr.finalize()
    assert result["text"] == ""
