"""DawaVaani local clinical API. No API key is required to boot or to approve."""

from __future__ import annotations

import os
import tempfile
from contextlib import asynccontextmanager
from pathlib import Path
from uuid import uuid4

from fastapi import FastAPI, File, Form, HTTPException, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from data.presets import PRESETS
from drug_matcher import matcher
from parser import parse_prescription
from prescriptions import load_prescription, save_prescription
from schemas import ApproveRequest, ApproveResponse, ParseRequest, ParseResponse, RenderCardRequest
from stt import transcribe, whisper_ready, whisper_status
from templates import LANGUAGE_LABELS, build_patient_content
from tts import AUDIO_DIR, generate_audio


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # The image already contains the Whisper weights. Warm them before traffic.
    if os.environ.get("PRELOAD_WHISPER") == "1":
        try:
            whisper_ready()
        except Exception:
            pass
    yield


app = FastAPI(title="DawaVaani", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

AUDIO_DIR.mkdir(parents=True, exist_ok=True)

_AUDIO_SUFFIXES = {".webm", ".wav", ".ogg", ".mp3", ".m4a", ".mp4", ".mpeg", ".flac"}


def _mode() -> str:
    return "local_deterministic"


def _llm_configured() -> bool:
    return bool(os.environ.get("GEMINI_API_KEY", "").strip())


def _public_patient_url() -> str:
    return os.environ.get("PUBLIC_PATIENT_URL", "https://140-245-206-98.sslip.io").strip().rstrip("/")


@app.api_route("/", methods=["GET", "HEAD"])
def root():
    return Response(status_code=200, media_type="application/json", content=b'{"status":"ok"}')


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "mode": _mode(),
        "whisper_ready": whisper_status(),
        "llm_key_configured": _llm_configured(),
        "public_patient_url": _public_patient_url(),
    }


@app.get("/api/presets")
def presets():
    return PRESETS


@app.post("/api/parse", response_model=ParseResponse)
def parse_route(body: ParseRequest):
    if not body.transcript.strip():
        raise HTTPException(status_code=400, detail="Transcript is empty")
    return parse_prescription(body.transcript, body.language or "hi")


@app.post("/api/transcribe", response_model=ParseResponse)
async def transcribe_route(
    audio: UploadFile = File(...),
    language: str | None = Form(None),
):
    raw = await audio.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Audio file is empty")
    suffix = Path(audio.filename or "capture.webm").suffix.lower()
    if suffix not in _AUDIO_SUFFIXES:
        suffix = ".webm"
    temp_path = None
    try:
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as handle:
            handle.write(raw)
            temp_path = handle.name
        try:
            transcript = transcribe(temp_path, language)
        except Exception as exc:
            raise HTTPException(status_code=503, detail=f"Local speech recognition is unavailable: {exc}") from exc
    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)
    return parse_prescription(transcript, language or "hi")


@app.get("/api/drugs/search")
def search_drugs(q: str = "", limit: int = 8):
    return matcher.search(q, limit)


@app.post("/api/approve", response_model=ApproveResponse)
async def approve(body: ApproveRequest):
    if not body.medications:
        raise HTTPException(status_code=400, detail="At least one medication is required")
    problems: list[str] = []
    for med in body.medications:
        if med.as_needed:
            continue
        if not med.duration_days or med.duration_days <= 0:
            problems.append(f"{med.name}: duration_days")
        if med.morning == 0 and med.afternoon == 0 and med.night == 0:
            problems.append(f"{med.name}: schedule")
    if problems:
        raise HTTPException(
            status_code=400,
            detail={
                "message": "Doctor confirmation is still required before patient delivery.",
                "problems": problems,
            },
        )

    language = body.language if body.language in LANGUAGE_LABELS else "en"
    payload = [med.model_dump() for med in body.medications]
    content = build_patient_content(
        body.patient_name,
        language,
        payload,
        body.red_flag_symptom,
        body.red_flag_codes,
        body.general_instructions,
    )
    rx_id = uuid4().hex[:8]
    audio_url = await generate_audio(content["patient_script_local"], language, rx_id)
    saved = {
        "prescription_id": rx_id,
        "rx_id": rx_id,
        "language": language,
        "language_label": LANGUAGE_LABELS[language],
        "approved": True,
        "patient_name": body.patient_name,
        "patient_script_local": content["patient_script_local"],
        "localized_card": content["localized_card"],
        "audio_url": audio_url,
        "mode": _mode(),
        "medications": payload,
        "red_flag_symptom": body.red_flag_symptom,
        "red_flag_codes": list(body.red_flag_codes or []),
        "general_instructions": list(body.general_instructions or []),
    }
    save_prescription(rx_id, saved)
    return saved


@app.post("/api/render-card")
async def render_card(body: RenderCardRequest):
    """Statelessly render a 4-block localized card + neural MP3 from a shared QR payload."""
    if not body.medications:
        raise HTTPException(status_code=400, detail="At least one medication is required")
    language = body.language if body.language in LANGUAGE_LABELS else "en"
    payload = [med.model_dump() for med in body.medications]
    content = build_patient_content(
        body.patient_name,
        language,
        payload,
        body.red_flag_symptom,
        body.red_flag_codes,
        body.general_instructions,
    )
    raw_id = (body.rx_id or "").strip()
    clean_id = "".join(ch for ch in raw_id if ch.isalnum() or ch in ("-", "_"))[:32] or "shared"
    audio_url = await generate_audio(content["patient_script_local"], language, clean_id)
    return {
        "prescription_id": clean_id,
        "rx_id": clean_id,
        "language": language,
        "language_label": LANGUAGE_LABELS[language],
        "approved": True,
        "patient_name": body.patient_name,
        "patient_script_local": content["patient_script_local"],
        "localized_card": content["localized_card"],
        "audio_url": audio_url,
        "mode": _mode(),
        "medications": payload,
        "red_flag_symptom": body.red_flag_symptom,
        "red_flag_codes": list(body.red_flag_codes or []),
        "general_instructions": list(body.general_instructions or []),
    }


@app.get("/api/prescriptions/{rx_id}")
async def get_prescription(rx_id: str, lang: str | None = None):
    saved = load_prescription(rx_id)
    if saved is None:
        raise HTTPException(status_code=404, detail="Prescription not found")
    requested = (lang or "").strip().lower()
    target_lang = requested if requested in LANGUAGE_LABELS else saved.get("language", "en")
    if target_lang == saved.get("language") and saved.get("localized_card") and saved.get("audio_url"):
        return saved
    content = build_patient_content(
        saved.get("patient_name"),
        target_lang,
        saved.get("medications") or [],
        saved.get("red_flag_symptom"),
        saved.get("red_flag_codes"),
        saved.get("general_instructions"),
    )
    audio_url = await generate_audio(content["patient_script_local"], target_lang, rx_id)
    return {
        **saved,
        "language": target_lang,
        "language_label": LANGUAGE_LABELS[target_lang],
        "patient_script_local": content["patient_script_local"],
        "localized_card": content["localized_card"],
        "audio_url": audio_url,
    }


app.mount("/audio", StaticFiles(directory=str(AUDIO_DIR)), name="audio")
