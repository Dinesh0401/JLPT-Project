import pytest
from app.ai.voicevox_client import VoicevoxClient, VoicevoxUnavailable


@pytest.mark.asyncio
async def test_voicevox_synthesize_returns_audio_and_phonemes():
    client = VoicevoxClient(base_url="http://localhost:50021")
    if not await client.is_available():
        pytest.skip("VOICEVOX not running on localhost:50021")
    result = await client.synthesize("こんにちは", speaker_id=2)
    assert isinstance(result["audio"], (bytes, bytearray))
    assert len(result["audio"]) > 1000
    assert isinstance(result["phonemes"], list)
    assert all("phoneme" in p and "t_start_ms" in p and "t_end_ms" in p for p in result["phonemes"])


@pytest.mark.asyncio
async def test_voicevox_unavailable_raises():
    client = VoicevoxClient(base_url="http://localhost:59999")
    with pytest.raises(VoicevoxUnavailable):
        await client.synthesize("テスト", speaker_id=2)
