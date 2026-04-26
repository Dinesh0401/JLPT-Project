"""
Streaming ASR wrapper around faster-whisper.
Emits partials from a rolling buffer; emits finals on flush.
Uses kotoba-whisper-v2.0 for Japanese in production; 'tiny' in tests.
"""
from __future__ import annotations

import asyncio
import threading
from typing import Optional

import numpy as np

_SAMPLE_RATE = 16000
_PARTIAL_WINDOW_SEC = 1.0


class StreamingASR:
    _shared_model = None
    _shared_model_name: Optional[str] = None
    _shared_lock = threading.Lock()

    def __init__(
        self,
        model_name: str = "kotoba-tech/kotoba-whisper-v2.0-faster",
        language: str = "ja",
        compute_type: str = "int8",
    ):
        self.model_name = model_name
        self.language = language
        self.compute_type = compute_type
        self._buffer = bytearray()
        self._last_partial_len = 0

    @classmethod
    def _load_model(cls, name: str, compute_type: str):
        with cls._shared_lock:
            if cls._shared_model is None or cls._shared_model_name != name:
                from faster_whisper import WhisperModel
                cls._shared_model = WhisperModel(name, device="cpu", compute_type=compute_type)
                cls._shared_model_name = name
        return cls._shared_model

    async def start(self) -> None:
        await asyncio.to_thread(self._load_model, self.model_name, self.compute_type)
        self._buffer = bytearray()
        self._last_partial_len = 0

    def push_pcm16(self, data: bytes) -> None:
        self._buffer.extend(data)

    def reset(self) -> None:
        self._buffer = bytearray()
        self._last_partial_len = 0

    def _buffer_to_float32(self) -> np.ndarray:
        if not self._buffer:
            return np.zeros(0, dtype=np.float32)
        pcm = np.frombuffer(bytes(self._buffer), dtype=np.int16)
        return pcm.astype(np.float32) / 32768.0

    async def maybe_partial(self) -> Optional[dict]:
        samples = len(self._buffer) // 2
        if samples - self._last_partial_len < int(_SAMPLE_RATE * _PARTIAL_WINDOW_SEC):
            return None
        self._last_partial_len = samples
        return await self._transcribe(beam_size=1)

    async def finalize(self) -> dict:
        return await self._transcribe(beam_size=5)

    async def _transcribe(self, beam_size: int) -> dict:
        audio = self._buffer_to_float32()
        if audio.size == 0:
            return {"text": "", "reading": ""}
        model = self._load_model(self.model_name, self.compute_type)

        def _run():
            segments, _ = model.transcribe(
                audio,
                language=self.language,
                beam_size=beam_size,
                vad_filter=False,
            )
            return "".join(seg.text for seg in segments).strip()

        text = await asyncio.to_thread(_run)
        reading = _to_reading(text) if text else ""
        return {"text": text, "reading": reading}


def _to_reading(text: str) -> str:
    try:
        import pykakasi
        kks = pykakasi.kakasi()
        tokens = kks.convert(text)
        return "".join(t["hira"] for t in tokens)
    except Exception:
        return ""
