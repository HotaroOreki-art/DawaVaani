"""Indian neural speech with a gTTS fallback. Offline machines still get the script."""

from __future__ import annotations

import hashlib
from pathlib import Path

AUDIO_DIR = Path(__file__).resolve().parent / "audio_cache"
CACHE_DIR = AUDIO_DIR
AUDIO_DIR.mkdir(parents=True, exist_ok=True)

NEURAL_VOICES = {
    "hi": "hi-IN-SwaraNeural",
    "kn": "kn-IN-SapnaNeural",
    "mr": "mr-IN-AarohiNeural",
    "ta": "ta-IN-PallaviNeural",
    "en": "en-IN-NeerjaNeural",
}
_GTTS_LANG = {"hi": "hi", "kn": "kn", "mr": "mr", "ta": "ta", "en": "en"}
_RATE = "-8%"


def _file_for(prefix: str, language: str, text: str, voice: str, rx_id: str = "") -> tuple[str, Path]:
    digest = hashlib.sha256(
        f"{prefix}|{voice}|{_RATE}|{language}|{rx_id}|{text}".encode("utf-8")
    ).hexdigest()[:20]
    filename = f"{language}_{digest}.mp3"
    return filename, AUDIO_DIR / filename


def _usable(path: Path) -> bool:
    return path.exists() and path.stat().st_size > 1000


def _save_gtts(text: str, language: str, path: Path) -> None:
    from gtts import gTTS

    gTTS(text=text, lang=_GTTS_LANG.get(language, "en")).save(str(path))


async def generate_audio(text: str, lang: str, rx_id: str = "") -> str | None:
    """Return `/audio/<file>` or None when both neural and gTTS synthesis fail."""
    language = lang if lang in NEURAL_VOICES else "en"
    voice = NEURAL_VOICES[language]
    edge_name, edge_path = _file_for("edge", language, text, voice, rx_id)
    if _usable(edge_path):
        return f"/audio/{edge_name}"
    try:
        import edge_tts

        communicate = edge_tts.Communicate(text, voice, rate=_RATE)
        await communicate.save(str(edge_path))
        if _usable(edge_path):
            return f"/audio/{edge_name}"
    except Exception as exc:
        print(f"[TTS ERROR] {exc}")
        edge_path.unlink(missing_ok=True)

    gtts_name, gtts_path = _file_for("gtts", language, text, "gtts", rx_id)
    if _usable(gtts_path):
        return f"/audio/{gtts_name}"
    try:
        _save_gtts(text, language, gtts_path)
    except Exception as exc:
        print(f"[TTS ERROR] {exc}")
        gtts_path.unlink(missing_ok=True)
        return None
    if not _usable(gtts_path):
        return None
    return f"/audio/{gtts_name}"
