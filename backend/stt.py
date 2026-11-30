"""Local faster-whisper speech recognition with an Indian clinical prompt."""

from __future__ import annotations

import os
from pathlib import Path

CLINICAL_PROMPT = (
    "Ramesh ji, take Azithromycin 500 mg once in the morning after food for 3 days. "
    "Take Dolo 650 only if you have fever. Pan-D before food empty stomach. "
    "Augmentin 625 morning and night after food. Cetirizine 10 at night. "
    "Come back to the clinic immediately if you have chest pain or breathing trouble."
)

_model = None
_load_error: Exception | None = None

VAD_PARAMETERS = {"min_silence_duration_ms": 500, "speech_pad_ms": 300}


def model_dir() -> str:
    return os.environ.get("WHISPER_DOWNLOAD_ROOT", str(Path(__file__).resolve().parent / "models"))


def model_name() -> str:
    raw = os.environ.get("WHISPER_MODEL", "small").strip().lower()
    return raw if raw in {"tiny", "base", "small"} else "small"


def get_model():
    global _model, _load_error
    if _model is not None:
        return _model
    if _load_error is not None:
        raise _load_error
    try:
        from faster_whisper import WhisperModel

        root = model_dir()
        Path(root).mkdir(parents=True, exist_ok=True)
        name = model_name()
        # The hosted machine has 512 MB. Tiny with one thread stays inside that.
        threads = 1 if name == "tiny" else 2
        _model = WhisperModel(
            name,
            device="cpu",
            compute_type="int8",
            download_root=root,
            cpu_threads=threads,
            num_workers=1,
        )
        return _model
    except Exception as exc:  # pragma: no cover - surfaced via health
        _load_error = exc
        raise


def whisper_status() -> bool:
    """Report whether the selected weights exist without loading them into memory."""
    if _model is not None:
        return True
    root = Path(model_dir())
    needle = f"faster-whisper-{model_name()}"
    try:
        return any(needle in path.name for path in root.iterdir())
    except OSError:
        return False


def whisper_ready() -> bool:
    try:
        get_model()
        return True
    except Exception:
        return False


def transcribe(path: str, language: str | None = None) -> str:
    del language  # Roman Hinglish is parsed downstream; forcing English avoids Devanagari drift.
    model = get_model()
    segments, _info = model.transcribe(
        path,
        language="en",
        initial_prompt=CLINICAL_PROMPT,
        beam_size=1 if model_name() == "tiny" else 3,
        temperature=0.0,
        vad_filter=True,
        vad_parameters=VAD_PARAMETERS,
        condition_on_previous_text=False,
    )
    return " ".join(segment.text.strip() for segment in segments).strip()
