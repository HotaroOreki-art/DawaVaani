"""Optional online translation. Never required, and never needs an API key."""

from __future__ import annotations

from functools import lru_cache


@lru_cache(maxsize=512)
def safe_translate(text: str, target_lang: str) -> str:
    """Return a translation, or the original text when the machine is offline."""
    cleaned = (text or "").strip()
    if not cleaned or target_lang in {"en", "auto", ""}:
        return cleaned
    try:
        from deep_translator import GoogleTranslator

        translated = GoogleTranslator(source="auto", target=target_lang).translate(cleaned)
        return (translated or cleaned).strip()
    except Exception:
        return cleaned
