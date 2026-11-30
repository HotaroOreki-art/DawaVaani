"""End-to-end checks for the zero-key DawaVaani API.

Run from anywhere:
    python backend/test_api.py
"""

from __future__ import annotations

import sys
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))

from fastapi.testclient import TestClient  # noqa: E402

from data.presets import PRESETS  # noqa: E402
from main import app  # noqa: E402
from tts import CACHE_DIR  # noqa: E402

client = TestClient(app)


def _preset(preset_id: str) -> dict:
    return next(item for item in PRESETS if item["id"] == preset_id)


def _parse(preset_id: str) -> dict:
    preset = _preset(preset_id)
    response = client.post("/api/parse", json={"transcript": preset["transcript"], "language": preset["language"]})
    assert response.status_code == 200, response.text
    return response.json()


def _med(body: dict, name: str) -> dict:
    return next(item for item in body["medications"] if item["name"] == name)


def test_drug_dictionary_size():
    from drug_matcher import load_drugs

    drugs = load_drugs()
    assert len(drugs) >= 120
    names = {drug["name"] for drug in drugs}
    for required in ("Azithromycin", "Erythromycin", "Clonazepam", "Clobazam", "Metformin", "Metronidazole", "Amlodipine", "Amiloride", "Hydroxyzine", "Hydralazine", "ORS"):
        assert required in names


def test_presets():
    response = client.get("/api/presets")
    assert response.status_code == 200
    body = response.json()
    assert [item["id"] for item in body] == [
        "hinglish_missing_duration",
        "hinglish_complete",
        "kanglish_opd",
        "lasa_safety_test",
    ]


def test_hinglish_missing_duration_safety_gate():
    body = _parse("hinglish_missing_duration")
    assert body["mode"] == "local_deterministic"
    assert body["patient_name"] == "Ramesh ji"
    assert body["requires_doctor_confirmation"] is True
    assert body["red_flag_symptom"]
    assert "saans" in body["red_flag_symptom"].lower()

    azithromycin = _med(body, "Azithromycin")
    assert azithromycin["morning"] == 1
    assert azithromycin["afternoon"] == 0
    assert azithromycin["night"] == 0
    assert azithromycin["meal_timing"] == "AFTER_FOOD"
    assert azithromycin["duration_days"] is None
    assert "duration_days" in azithromycin["missing_fields"]
    assert azithromycin["lasa_warning"]
    assert "Erythromycin" in azithromycin["lasa_warning"]
    assert any("Erythromycin" in warning for warning in body["warnings"])

    paracetamol = _med(body, "Paracetamol")
    assert paracetamol["as_needed"] is True
    assert paracetamol["strength"] == "650mg"
    assert "duration_days" not in paracetamol["missing_fields"]


def test_hinglish_complete():
    body = _parse("hinglish_complete")
    assert body["patient_name"] == "Sunita devi"
    assert body["requires_doctor_confirmation"] is False
    metformin = _med(body, "Metformin")
    assert (metformin["morning"], metformin["afternoon"], metformin["night"]) == (1, 0, 1)
    assert metformin["duration_days"] == 30
    assert metformin["meal_timing"] == "AFTER_FOOD"
    assert metformin["lasa_warning"] and "Metronidazole" in metformin["lasa_warning"]
    amlodipine = _med(body, "Amlodipine")
    assert amlodipine["morning"] == 1
    assert amlodipine["duration_days"] == 30
    assert amlodipine["strength"] == "5mg"
    assert "Chakkar" in (body["red_flag_symptom"] or "")


def test_kanglish_opd():
    body = _parse("kanglish_opd")
    assert body["patient_name"] == "Manjunath avare"
    amox = _med(body, "Amoxicillin")
    assert (amox["morning"], amox["night"]) == (1, 1)
    assert amox["afternoon"] == 0
    assert amox["meal_timing"] == "AFTER_FOOD"
    assert amox["duration_days"] == 5
    panto = _med(body, "Pantoprazole")
    assert panto["morning"] == 1
    assert panto["meal_timing"] == "EMPTY_STOMACH"
    assert panto["duration_days"] == 5
    assert body["requires_doctor_confirmation"] is False
    assert body["red_flag_symptom"]


def test_lasa_clonazepam():
    body = _parse("lasa_safety_test")
    assert body["patient_name"] == "Vikram ji"
    clonazepam = _med(body, "Clonazepam")
    assert clonazepam["night"] == 1
    assert clonazepam["morning"] == 0
    assert clonazepam["duration_days"] == 7
    assert clonazepam["strength"] == "0.5mg"
    assert clonazepam["lasa_warning"] and "Clobazam" in clonazepam["lasa_warning"]
    assert clonazepam["missing_fields"] == []
    panto = _med(body, "Pantoprazole")
    assert panto["meal_timing"] == "EMPTY_STOMACH"
    assert panto["duration_days"] == 14
    assert panto["morning"] == 1


def test_spoken_duration_and_weeks():
    response = client.post(
        "/api/parse",
        json={"transcript": "Ravi ji, Ibuprofen 400 subah shaam khane ke baad paanch din.", "language": "hi"},
    )
    assert response.status_code == 200
    med = _med(response.json(), "Ibuprofen")
    assert (med["morning"], med["night"]) == (1, 1)
    assert med["duration_days"] == 5

    weeks = client.post(
        "/api/parse",
        json={"transcript": "Ravi ji, Atorvastatin 10 night 2 weeks.", "language": "en"},
    )
    statin = _med(weeks.json(), "Atorvastatin")
    assert statin["night"] == 1
    assert statin["duration_days"] == 14


def test_approve_rejects_missing_duration():
    parsed = _parse("hinglish_missing_duration")
    response = client.post(
        "/api/approve",
        json={
            "patient_name": parsed["patient_name"],
            "language": "hi",
            "medications": parsed["medications"],
            "red_flag_symptom": parsed["red_flag_symptom"],
        },
    )
    assert response.status_code == 400


def test_approve_audio_for_patient_languages():
    parsed = _parse("hinglish_complete")
    # Fill nothing — this preset is already complete. LASA does not block the API.
    for language, start in (("hi", "\u0900"), ("kn", "\u0c80"), ("mr", "\u0900"), ("ta", "\u0b80")):
        response = client.post(
            "/api/approve",
            json={
                "patient_name": parsed["patient_name"],
                "language": language,
                "medications": parsed["medications"],
                "red_flag_symptom": parsed["red_flag_symptom"],
            },
        )
        assert response.status_code == 200, response.text
        body = response.json()
        assert body["approved"] is True
        assert body["language"] == language
        script = body["patient_script_local"]
        assert script
        assert any(start <= char <= chr(ord(start) + 0x7F) for char in script)
        assert body["localized_card"]["lines"]
        audio_url = body["audio_url"]
        assert audio_url, f"Speech synthesis did not produce audio for {language}"
        filename = audio_url.rsplit("/", 1)[-1]
        path = CACHE_DIR / filename
        assert path.exists() and path.stat().st_size > 500
        header = path.read_bytes()[:3]
        assert header == b"ID3" or header[0] == 0xFF
        served = client.get(audio_url)
        assert served.status_code == 200
        assert served.headers["content-type"].startswith("audio/mpeg")


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["mode"] == "local_deterministic"
    assert body["llm_key_configured"] is False
    assert body["whisper_ready"] is True


def _paused_wav(path: Path) -> None:
    import math
    import struct

    rate = 16000
    frames = []

    def tone(seconds: float, freq: float) -> None:
        for i in range(int(rate * seconds)):
            sample = int(5000 * math.sin(2 * math.pi * freq * i / rate))
            frames.append(struct.pack("<h", sample))

    def silence(seconds: float) -> None:
        frames.append(b"\x00\x00" * int(rate * seconds))

    tone(0.35, 180)
    silence(1.1)
    tone(0.35, 240)
    with wave.open(str(path), "w") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(rate)
        handle.writeframes(b"".join(frames))


def _sine_wav(path: Path) -> None:
    import math
    import struct

    rate = 16000
    seconds = 1
    frames = []
    for i in range(rate * seconds):
        sample = int(8000 * math.sin(2 * math.pi * 220 * i / rate))
        frames.append(struct.pack("<h", sample))
    with wave.open(str(path), "w") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(rate)
        handle.writeframes(b"".join(frames))


def test_self_correction_duration_and_removal():
    response = client.post(
        "/api/parse",
        json={
            "transcript": (
                "Ramesh ji, Azithromycin 500 subah khane ke baad 3 din, "
                "ruko 3 nahi 5 din kardo, aur Paracetamol 650 hata do"
            ),
            "language": "hi",
        },
    )
    assert response.status_code == 200, response.text
    body = response.json()
    names = [item["name"] for item in body["medications"]]
    assert names == ["Azithromycin"]
    azithromycin = body["medications"][0]
    assert azithromycin["duration_days"] == 5
    assert azithromycin["morning"] == 1
    assert azithromycin["meal_timing"] == "AFTER_FOOD"
    assert azithromycin["strength"] == "500mg"
    assert any("duration" in note and "5" in note for note in body["corrections_applied"])
    assert any("Paracetamol" in note for note in body["corrections_applied"])


def test_brand_catalog_and_timing_words():
    response = client.post(
        "/api/parse",
        json={
            "transcript": "Ramesh ji, Dolo 650 sirf bukhar aane par, aur Pan-D subah khali pet 7 din",
            "language": "hi",
        },
    )
    assert response.status_code == 200, response.text
    body = response.json()
    dolo = _med(body, "Dolo")
    assert dolo["as_needed"] is True
    assert dolo["verified_in_indian_db"] is True
    assert "Paracetamol" in (dolo["generic_composition"] or "")
    pan = _med(body, "Pan-D")
    assert pan["verified_in_indian_db"] is True
    assert pan["morning"] == 1
    assert pan["meal_timing"] == "EMPTY_STOMACH"
    assert pan["duration_days"] == 7
    assert "Pantoprazole" in (pan["generic_composition"] or "")
    assert "Domperidone" in (pan["generic_composition"] or "")

    timing = client.post(
        "/api/parse",
        json={"transcript": "Ramesh ji subah raat khane ke baad 5 din", "language": "hi"},
    )
    assert timing.status_code == 200, timing.text
    assert timing.json()["medications"] == []


def test_transcribe_wav():
    wav_path = ROOT / "audio_cache" / "probe.wav"
    wav_path.parent.mkdir(parents=True, exist_ok=True)
    _sine_wav(wav_path)
    with wav_path.open("rb") as handle:
        response = client.post("/api/transcribe", files={"audio": ("probe.wav", handle, "audio/wav")}, data={"language": "en"})
    assert response.status_code == 200, response.text
    body = response.json()
    assert "transcript" in body
    assert "medications" in body
    assert "corrections_applied" in body
    assert body["mode"] == "local_deterministic"


def test_asr_phonetic_cleanup():
    response = client.post(
        "/api/parse",
        json={
            "transcript": (
                "Ramesh Chi, Azithromycin, Aansu, subah, khane ke baad, lini hai aur "
                "Dolos, X-50, sirf, Mukhar, Anupar agar saans bhune lagi, ye chest pain ho, "
                "to turan clinic vapas aajan hai"
            ),
            "language": "hi",
        },
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["patient_name"] == "Ramesh ji"
    assert [item["name"] for item in body["medications"]] == ["Azithromycin", "Dolo"]
    azithromycin = _med(body, "Azithromycin")
    assert azithromycin["strength"] in {"500mg", "500 mg"}
    assert azithromycin["morning"] == 1
    assert azithromycin["meal_timing"] == "AFTER_FOOD"
    assert azithromycin["duration_days"] is None
    assert "duration_days" in azithromycin["missing_fields"]
    assert body["requires_doctor_confirmation"] is True
    dolo = _med(body, "Dolo")
    assert "Paracetamol" in (dolo["generic_composition"] or "")
    assert dolo["strength"] in {"650mg", "650 mg"}
    assert dolo["as_needed"] is True
    assert dolo["as_needed_reason"] == "fever"
    assert body["red_flag_symptom"]
    assert any("red flag" in warning.lower() or "saans" in warning.lower() for warning in body["warnings"])


VIKRAM_WHISPER = (
    "Vikram ji 2 Vikram ji Pahendi Subah khadi pe 8 saad pe 9 nu. "
    "Augmentin 625 Subah aur rath khaane ke baad 5 din. "
    "Aur Cetary Rizin 10 karath ko sohne se pehle 5 din. "
    "Havar skin pe rash hai toh dawa bhand kar ki wapas dikhana."
)


def test_hinglish_whisper_split_names():
    response = client.post("/api/parse", json={"transcript": VIKRAM_WHISPER, "language": "hi"})
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["patient_name"].lower() == "vikram ji"
    names = [item["name"] for item in body["medications"]]
    assert len(names) == 3, names
    pan = next(item for item in body["medications"] if "Pantoprazole" in item["name"] or item["name"] == "Pan-D")
    assert pan["morning"] == 1
    assert pan["meal_timing"] == "EMPTY_STOMACH"
    assert pan["duration_days"] == 7
    augmentin = next(
        item
        for item in body["medications"]
        if "clavulan" in item["name"].lower() or item["name"] in {"Augmentin", "Amoxicillin Clavulanate"}
    )
    assert augmentin["strength"] in {"625mg", "625 mg"}
    assert augmentin["morning"] == 1
    assert augmentin["night"] == 1
    assert augmentin["meal_timing"] == "AFTER_FOOD"
    assert augmentin["duration_days"] == 5
    cetirizine = _med(body, "Cetirizine")
    assert cetirizine["strength"] in {"10mg", "10 mg"}
    assert cetirizine["night"] == 1
    assert cetirizine["duration_days"] == 5
    assert cetirizine["confidence"] >= 0.9
    assert body["red_flag_symptom"]
    assert "rash" in body["red_flag_symptom"].lower()


ENGLISH_CLINIC = (
    "Vitramji Pan-D morning empty stomach 7 days. "
    "Augmentin 625 morning and night after 5 days. "
    "Cetirizine 10 at night before sleeping 5 days. "
    "Come back to the clinic immediately if you have chest pain or breathing."
)


def test_english_clinic_no_phantom_drugs():
    response = client.post("/api/parse", json={"transcript": ENGLISH_CLINIC, "language": "en"})
    assert response.status_code == 200, response.text
    body = response.json()
    names = [item["name"] for item in body["medications"]]
    assert names == ["Pan-D", "Augmentin", "Cetirizine"], names
    assert "Pantoprazole" in (body["medications"][0]["generic_composition"] or "")
    assert "Domperidone" in (body["medications"][0]["generic_composition"] or "")
    assert "Amoxicillin" in (body["medications"][1]["generic_composition"] or "")
    assert "Clavulanic" in (body["medications"][1]["generic_composition"] or "")
    assert "sleeping" not in " ".join(names).lower()
    assert "baclofen" not in " ".join(names).lower()
    pan, augmentin, cetirizine = body["medications"]
    assert pan["strength"] == "40mg"
    assert pan["morning"] == 1
    assert pan["afternoon"] == 0
    assert pan["night"] == 0
    assert pan["meal_timing"] == "EMPTY_STOMACH"
    assert pan["duration_days"] == 7
    assert augmentin["strength"] == "625mg"
    assert augmentin["morning"] == 1
    assert augmentin["night"] == 1
    assert augmentin["duration_days"] == 5
    assert cetirizine["strength"] == "10mg"
    assert cetirizine["night"] == 1
    assert cetirizine["morning"] == 0
    assert cetirizine["duration_days"] == 5
    assert cetirizine["missing_fields"] == []
    assert body["red_flag_symptom"]
    assert "chest_pain" in body["red_flag_codes"]
    assert "breathing_trouble" in body["red_flag_codes"]


def test_sos_reason_and_localized_warning():
    from templates import build_patient_content

    response = client.post(
        "/api/parse",
        json={
            "transcript": "Ramesh ji Dolo 650 only when fever or body pain. Kuch ho toh wapas aana.",
            "language": "hi",
        },
    )
    assert response.status_code == 200, response.text
    body = response.json()
    dolo = _med(body, "Dolo")
    assert dolo["as_needed"] is True
    assert dolo["as_needed_reason"] == "fever or body pain"
    assert "duration_days" not in dolo["missing_fields"]
    assert "schedule" not in dolo["missing_fields"]
    assert body["red_flag_codes"] == ["general_worsening"]
    english = build_patient_content(None, "en", [dolo], body["red_flag_symptom"], body["red_flag_codes"])
    script = english["patient_script_local"]
    assert "Take ONLY when needed (not daily)." in script
    assert "ONLY when fever or body pain" in script
    assert script.rstrip().endswith("Come back to the clinic immediately if symptoms get worse.")
    hindi = build_patient_content(None, "hi", [dolo], body["red_flag_symptom"], body["red_flag_codes"])
    warning = next(section for section in hindi["localized_card"]["sections"] if section["id"] == "warning")
    assert warning["title"] == "क्लिनिक वापस आएँ अगर"
    assert warning["lines"][0].startswith("कुछ भी तकलीफ")
    assert "Come back" not in warning["title"]
    assert "बुखार या बदन दर्द" in hindi["patient_script_local"]
    assert "रोज़ नहीं" in hindi["patient_script_local"]
    assert dolo["meal_timing"] == "IRRESPECTIVE_OF_FOOD"


def test_unverified_strength_suggestion():
    response = client.post(
        "/api/parse",
        json={"transcript": "Ramesh ji Robo 650 subah khane ke baad 3 din", "language": "hi"},
    )
    assert response.status_code == 200, response.text
    body = response.json()
    robo = next(item for item in body["medications"] if item["name"].lower() == "robo")
    assert robo["verified_in_indian_db"] is False
    assert robo["suggested_match"] == "Dolo 650"
    assert "name" in robo["missing_fields"]
    assert robo["confidence"] < 0.85


def test_strength_anchored_mishearings():
    transcript = (
        "Suresh ji clones of pan 0.5 at night time for 7 days and Kaskitalo pram 10 "
        "in the morning after breakfast for 14 days. Do not stop this medicine therapy. "
        "Meenagee M-oxaline 500 morning and night after food for 3 days. "
        "Weight note 3 days make it 5 days. Pantoprasol 40 before breakfast for 5 days."
    )
    response = client.post("/api/parse", json={"transcript": transcript, "language": "en"})
    assert response.status_code == 200, response.text
    body = response.json()
    names = [item["name"] for item in body["medications"]]
    assert "stop" not in " ".join(names).lower()
    assert "therapy" not in " ".join(names).lower()
    joined = " ".join(body["general_instructions"]).lower()
    assert "do not stop" in joined

    def resolved(expected: str) -> dict:
        for item in body["medications"]:
            if expected.lower() in item["name"].lower():
                return item
            if any(expected.lower() in suggestion.lower() for suggestion in item.get("suggestions") or []):
                return item
        raise AssertionError(f"{expected} missing from {names} suggestions={[item.get('suggestions') for item in body['medications']]}")

    clonazepam = resolved("Clonazepam")
    assert clonazepam["strength"] == "0.5mg"
    assert clonazepam["night"] == 1
    assert clonazepam["duration_days"] == 7
    assert clonazepam["verified_in_indian_db"] is True or "Clonazepam" in (clonazepam.get("suggestions") or [])

    escitalopram = resolved("Escitalopram")
    assert escitalopram["strength"] == "10mg"
    assert escitalopram["morning"] == 1
    assert escitalopram["meal_timing"] == "AFTER_FOOD"
    assert escitalopram["duration_days"] == 14

    amoxicillin = resolved("Amoxicillin")
    assert amoxicillin["strength"] == "500mg"
    assert amoxicillin["morning"] == 1
    assert amoxicillin["night"] == 1
    assert amoxicillin["meal_timing"] == "AFTER_FOOD"
    assert amoxicillin["duration_days"] == 5

    pantoprazole = resolved("Pantoprazole")
    assert pantoprazole["strength"] == "40mg"
    assert pantoprazole["morning"] == 1
    assert pantoprazole["meal_timing"] == "BEFORE_FOOD"
    assert pantoprazole["duration_days"] == 5
    assert any("duration from 3 to 5" in note for note in body["corrections_applied"])


def test_opd_brand_phonetic_and_duplicate_salt():
    response = client.post(
        "/api/parse",
        json={
            "transcript": (
                "Ajai ji take Kombiflan morning and night after food for 3 days "
                "and take Dolo 650 only if you have fever or body pain."
            ),
            "language": "en",
        },
    )
    assert response.status_code == 200, response.text
    body = response.json()
    names = [item["name"] for item in body["medications"]]
    assert names == ["Combiflam", "Dolo"], names
    combiflam = _med(body, "Combiflam")
    assert combiflam["as_needed"] is False
    assert combiflam["morning"] == 1
    assert combiflam["night"] == 1
    assert combiflam["duration_days"] == 3
    assert combiflam["verified_in_indian_db"] is True
    composition = combiflam["generic_composition"] or ""
    assert "Ibuprofen" in composition and "Paracetamol" in composition
    dolo = _med(body, "Dolo")
    assert dolo["as_needed"] is True
    assert dolo["as_needed_reason"] == "fever or body pain"
    assert "Paracetamol" in (dolo["generic_composition"] or "")
    assert any("duplicate" in warning.lower() and "paracetamol" in warning.lower() for warning in body["warnings"])


def test_shelcal_brand_and_schedule():
    response = client.post(
        "/api/parse",
        json={"transcript": "Sunita devi, Shelcal 500 in the afternoon after lunch for 30 days.", "language": "en"},
    )
    assert response.status_code == 200, response.text
    body = response.json()
    shelcal = _med(body, "Shelcal")
    assert shelcal["strength"] == "500mg"
    assert shelcal["afternoon"] == 1
    assert shelcal["morning"] == 0
    assert shelcal["meal_timing"] == "AFTER_FOOD"
    assert shelcal["duration_days"] == 30
    assert "Calcium" in (shelcal["generic_composition"] or "")
    assert shelcal["verified_in_indian_db"] is True


def test_moxaline_resolves_to_amoxicillin():
    response = client.post(
        "/api/parse",
        json={
            "transcript": "Meena ji, M-oxaline 500 morning and night after food for 5 days.",
            "language": "en",
        },
    )
    assert response.status_code == 200, response.text
    body = response.json()
    names = [item["name"] for item in body["medications"]]
    joined = " ".join(names).lower()
    assert "oxaliplatin" not in joined
    assert "levitocririn" not in joined
    assert names == ["Amoxicillin"], names
    amoxicillin = body["medications"][0]
    assert amoxicillin["strength"] == "500mg"
    assert amoxicillin["morning"] == 1
    assert amoxicillin["night"] == 1
    assert amoxicillin["meal_timing"] == "AFTER_FOOD"
    assert amoxicillin["duration_days"] == 5


def test_approve_persists_rx_and_neural_audio():
    medication = {
        "name": "Amoxicillin",
        "strength": "500mg",
        "morning": 1,
        "afternoon": 0,
        "night": 1,
        "as_needed": False,
        "meal_timing": "AFTER_FOOD",
        "duration_days": 5,
    }
    for language in ("hi", "kn"):
        response = client.post(
            "/api/approve",
            json={"patient_name": "Meena ji", "language": language, "medications": [medication]},
        )
        assert response.status_code == 200, response.text
        body = response.json()
        rx_id = body["rx_id"]
        assert isinstance(rx_id, str) and len(rx_id) == 8
        assert body["audio_url"]
        saved = client.get(f"/api/prescriptions/{rx_id}")
        assert saved.status_code == 200, saved.text
        assert saved.json()["rx_id"] == rx_id
        audio = client.get(body["audio_url"])
        assert audio.status_code == 200, audio.text
        assert audio.headers["content-type"].startswith("audio/mpeg")
        assert len(audio.content) > 1000
        # Dynamic language switch on the saved patient link
        alt = "ta" if language == "hi" else "mr"
        switched = client.get(f"/api/prescriptions/{rx_id}?lang={alt}")
        assert switched.status_code == 200, switched.text
        switched_body = switched.json()
        assert switched_body["language"] == alt
        assert switched_body["audio_url"]
        switched_audio = client.get(switched_body["audio_url"])
        assert switched_audio.status_code == 200
        assert switched_audio.headers["content-type"].startswith("audio/mpeg")
        assert len(switched_audio.content) > 1000


def test_render_card_stateless_qr():
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json().get("public_patient_url", "").startswith("http")

    base_payload = {
        "rx_id": "qr998877",
        "patient_name": "Ramesh ji",
        "language": "hi",
        "medications": [
            {
                "name": "Dolo",
                "strength": "650mg",
                "morning": 1,
                "afternoon": 0,
                "night": 1,
                "as_needed": False,
                "meal_timing": "AFTER_FOOD",
                "duration_days": 3,
            }
        ],
        "general_instructions": ["Drink warm water"],
        "red_flag_symptom": "chest pain",
        "red_flag_codes": ["chest_pain"],
    }
    res_hi = client.post("/api/render-card", json=base_payload)
    assert res_hi.status_code == 200, res_hi.text
    hi_body = res_hi.json()
    assert hi_body["rx_id"] == "qr998877"
    assert hi_body["language"] == "hi"
    assert hi_body["audio_url"]
    assert hi_body["localized_card"]["general_instructions"]
    audio_hi = client.get(hi_body["audio_url"])
    assert audio_hi.status_code == 200
    assert len(audio_hi.content) > 1000

    res_kn = client.post("/api/render-card", json={**base_payload, "language": "kn"})
    assert res_kn.status_code == 200, res_kn.text
    kn_body = res_kn.json()
    assert kn_body["language"] == "kn"
    assert kn_body["audio_url"] and kn_body["audio_url"] != hi_body["audio_url"]
    audio_kn = client.get(kn_body["audio_url"])
    assert audio_kn.status_code == 200
    assert len(audio_kn.content) > 1000


def test_transcribe_paused_clip():
    wav_path = ROOT / "audio_cache" / "paused.wav"
    wav_path.parent.mkdir(parents=True, exist_ok=True)
    _paused_wav(wav_path)
    with wav_path.open("rb") as handle:
        response = client.post(
            "/api/transcribe",
            files={"audio": ("paused.wav", handle, "audio/wav")},
            data={"language": "en"},
        )
    assert response.status_code == 200, response.text
    body = response.json()
    # Silero VAD should drop the long pause instead of inventing a paragraph.
    assert len(body["transcript"].split()) <= 12
    assert "corrections_applied" in body


def main() -> None:
    tests = [
        test_drug_dictionary_size,
        test_presets,
        test_hinglish_missing_duration_safety_gate,
        test_hinglish_complete,
        test_kanglish_opd,
        test_lasa_clonazepam,
        test_spoken_duration_and_weeks,
        test_approve_rejects_missing_duration,
        test_approve_audio_for_patient_languages,
        test_self_correction_duration_and_removal,
        test_brand_catalog_and_timing_words,
        test_asr_phonetic_cleanup,
        test_hinglish_whisper_split_names,
        test_english_clinic_no_phantom_drugs,
        test_sos_reason_and_localized_warning,
        test_unverified_strength_suggestion,
        test_strength_anchored_mishearings,
        test_opd_brand_phonetic_and_duplicate_salt,
        test_shelcal_brand_and_schedule,
        test_moxaline_resolves_to_amoxicillin,
        test_approve_persists_rx_and_neural_audio,
        test_render_card_stateless_qr,
        test_health,
        test_transcribe_wav,
        test_transcribe_paused_clip,
    ]
    for test in tests:
        print(f"RUN {test.__name__}")
        test()
        print(f"OK  {test.__name__}")
    print("ALL PASSED")


if __name__ == "__main__":
    main()
