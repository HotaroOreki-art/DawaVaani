"""Clinician-authored patient instructions in five Indian clinic languages.

Drug names stay recognisable. Surrounding instructions are native script so
speech synthesis pronounces the schedule naturally.
"""

from __future__ import annotations

import re

from translate import safe_translate

LANGUAGE_LABELS = {
    "hi": "Hindi",
    "kn": "Kannada",
    "mr": "Marathi",
    "ta": "Tamil",
    "en": "English",
}

_TIMES = {
    "en": {"morning": "in the morning", "afternoon": "in the afternoon", "night": "at night"},
    "hi": {"morning": "सुबह", "afternoon": "दोपहर", "night": "रात को"},
    "kn": {"morning": "ಬೆಳಿಗ್ಗೆ", "afternoon": "ಮಧ್ಯಾಹ್ನ", "night": "ರಾತ್ರಿ"},
    "mr": {"morning": "सकाळी", "afternoon": "दुपारी", "night": "रात्री"},
    "ta": {"morning": "காலையில்", "afternoon": "மதியத்தில்", "night": "இரவில்"},
}

_MEALS = {
    "en": {
        "EMPTY_STOMACH": "on an empty stomach",
        "BEFORE_FOOD": "before food",
        "AFTER_FOOD": "after food",
        "IRRESPECTIVE_OF_FOOD": "irrespective of food",
        "ANYTIME": "irrespective of food",
        "UNKNOWN": "",
    },
    "hi": {
        "EMPTY_STOMACH": "खाली पेट",
        "BEFORE_FOOD": "खाने से पहले",
        "AFTER_FOOD": "खाने के बाद",
        "IRRESPECTIVE_OF_FOOD": "खाने का कोई फर्क नहीं",
        "ANYTIME": "खाने का कोई फर्क नहीं",
        "UNKNOWN": "",
    },
    "kn": {
        "EMPTY_STOMACH": "ಖಾಲಿ ಹೊಟ್ಟೆಗೆ",
        "BEFORE_FOOD": "ಊಟಕ್ಕೆ ಮುಂಚೆ",
        "AFTER_FOOD": "ಊಟದ ನಂತರ",
        "IRRESPECTIVE_OF_FOOD": "ಊಟದ ಸಂಬಂಧವಿಲ್ಲ",
        "ANYTIME": "ಊಟದ ಸಂಬಂಧವಿಲ್ಲ",
        "UNKNOWN": "",
    },
    "mr": {
        "EMPTY_STOMACH": "पोट रिकामे असताना",
        "BEFORE_FOOD": "जेवणापूर्वी",
        "AFTER_FOOD": "जेवणानंतर",
        "IRRESPECTIVE_OF_FOOD": "जेवणाशी संबंध नाही",
        "ANYTIME": "जेवणाशी संबंध नाही",
        "UNKNOWN": "",
    },
    "ta": {
        "EMPTY_STOMACH": "வெறும் வயிற்றில்",
        "BEFORE_FOOD": "சாப்பிடுவதற்கு முன்",
        "AFTER_FOOD": "சாப்பிட்ட பிறகு",
        "IRRESPECTIVE_OF_FOOD": "உணவு பார்க்காமல்",
        "ANYTIME": "உணவு பார்க்காமல்",
        "UNKNOWN": "",
    },
}

_FORMS = {
    "en": "Tablet",
    "hi": "गोली",
    "kn": "ಮಾತ್ರೆ",
    "mr": "गोळी",
    "ta": "மாத்திரை",
}

_SECTION = {
    "daily": {
        "en": "Daily medicines.",
        "hi": "रोज़ की दवाइयाँ।",
        "kn": "ಪ್ರತಿದಿನದ ಔಷಧಿಗಳು.",
        "mr": "रोजची औषधे.",
        "ta": "தினசரி மருந்துகள்.",
    },
    "sos": {
        "en": "Take ONLY when needed (not daily).",
        "hi": "सिर्फ ज़रूरत पड़ने पर लें (रोज़ नहीं)।",
        "kn": "ಅಗತ್ಯವಿದ್ದಾಗ ಮಾತ್ರ ತೆಗೆದುಕೊಳ್ಳಿ (ಪ್ರತಿದಿನ ಬೇಡ).",
        "mr": "फक्त गरज पडल्यास घ्या (रोज नाही).",
        "ta": "தேவைப்பட்டால் மட்டும் எடுத்துக்கொள்ளுங்கள் (தினமும் அல்ல).",
    },
    "general": {
        "en": "General instructions.",
        "hi": "और ज़रूरी बातें।",
        "kn": "ಸಾಮಾನ್ಯ ಸೂಚನೆಗಳು.",
        "mr": "इतर सूचना.",
        "ta": "பொது அறிவுரைகள்.",
    },
    "warning": {
        "en": "Come back to the clinic if",
        "hi": "क्लिनिक वापस आएँ अगर",
        "kn": "ಕ್ಲಿನಿಕ್‌ಗೆ ಹಿಂತಿರುಗಿ",
        "mr": "क्लिनिकमध्ये परत या जर",
        "ta": "மருத்துவமனைக்கு திரும்புங்கள்",
    },
}

_GENERAL_PHRASES = [
    (
        re.compile(r"warm\s+water|plenty\s+of\s+\w*\s*water|drink\s+.*water|\b(?:paani|pani)\b", re.I),
        {
            "en": "Drink plenty of warm water.",
            "hi": "गुनगुना पानी खूब पिएँ।",
            "kn": "ಬಿಸಿ ನೀರನ್ನು ಸಾಕಷ್ಟು ಕುಡಿಯಿರಿ.",
            "mr": "कोमट पाणी भरपूर प्या.",
            "ta": "வெதுவெதுப்பான தண்ணீரை நிறைய குடியுங்கள்.",
        },
    ),
    (
        re.compile(r"\brest\b|\baaram\b|\baram\b", re.I),
        {
            "en": "Take rest.",
            "hi": "आराम करें।",
            "kn": "ವಿಶ್ರಾಂತಿ ತೆಗೆದುಕೊಳ್ಳಿ.",
            "mr": "आराम करा.",
            "ta": "ஓய்வு எடுத்துக்கொள்ளுங்கள்.",
        },
    ),
    (
        re.compile(r"complete\s+(?:the\s+)?(?:full\s+)?course|do\s+not\s+stop", re.I),
        {
            "en": "Complete the full course.",
            "hi": "पूरा कोर्स खत्म करें।",
            "kn": "ಪೂರ್ಣ ಕೋರ್ಸ್ ಮುಗಿಸಿ.",
            "mr": "पूर्ण कोर्स संपवा.",
            "ta": "முழு மருந்து முறையையும் முடியுங்கள்.",
        },
    ),
    (
        re.compile(r"follow[\s-]*up", re.I),
        {
            "en": "Come for follow-up.",
            "hi": "फॉलो-अप पर आएँ।",
            "kn": "ಮರುಪರೀಕ್ಷೆಗೆ ಬನ್ನಿ.",
            "mr": "फॉलो-अपला या.",
            "ta": "மறுபரிசோதனைக்கு வாருங்கள்.",
        },
    ),
]

_DOSE = {
    "en": "one dose",
    "hi": "एक गोली",
    "kn": "ಒಂದು ಮಾತ್ರೆ",
    "mr": "एक गोळी",
    "ta": "ஒரு மாத்திரை",
}

_REASONS = {
    "fever": {"en": "fever", "hi": "बुखार", "kn": "ಜ್ವರ", "mr": "ताप", "ta": "காய்ச்சல்"},
    "pain": {"en": "pain", "hi": "दर्द", "kn": "ನೋವು", "mr": "वेदना", "ta": "வலி"},
    "headache": {"en": "headache", "hi": "सिरदर्द", "kn": "ತಲೆನೋವು", "mr": "डोकेदुखी", "ta": "தலைவலி"},
    "acidity": {"en": "acidity", "hi": "एसिडिटी", "kn": "ಆಮ್ಲಪಿತ್ತ", "mr": "आम्लपित्त", "ta": "அமிலத் தொல்லை"},
    "vomiting": {"en": "vomiting", "hi": "उल्टी", "kn": "ವಾಂತಿ", "mr": "उलटी", "ta": "வாந்தி"},
    "fever or body pain": {
        "en": "fever or body pain",
        "hi": "बुखार या बदन दर्द",
        "kn": "ಜ್ವರ ಅಥವಾ ಮೈನೋವು",
        "mr": "ताप किंवा अंगदुखी",
        "ta": "காய்ச்சல் அல்லது உடல் வலி",
    },
    "as needed": {"en": "needed", "hi": "ज़रूरत", "kn": "ಅಗತ್ಯ", "mr": "गरज", "ta": "தேவை"},
}

_SOS_LINE = {
    "en": "Take ONLY when {reason} — not daily",
    "hi": "सिर्फ {reason} होने पर ही लें — रोज़ नहीं",
    "kn": "{reason} ಬಂದಾಗ ಮಾತ್ರ ತೆಗೆದುಕೊಳ್ಳಿ — ಪ್ರತಿದಿನ ಬೇಡ",
    "mr": "फक्त {reason} असतानाच घ्या — रोज नाही",
    "ta": "{reason} இருந்தால் மட்டும் எடுத்துக்கொள்ளுங்கள் — தினமும் அல்ல",
}

_FLAG_BITS = {
    "chest_pain": {"en": "chest pain", "hi": "सीने में दर्द", "kn": "ಎದೆ ನೋವು", "mr": "छातीत दुखणे", "ta": "மார்பு வலி"},
    "breathing_trouble": {
        "en": "breathing trouble",
        "hi": "साँस की तकलीफ",
        "kn": "ಉಸಿರಾಟದ ತೊಂದರೆ",
        "mr": "श्वासोच्छवासाची अडचण",
        "ta": "மூச்சுத் திணறல்",
    },
    "skin_rash": {"en": "a skin rash", "hi": "त्वचा पर चकत्ते", "kn": "ಚರ್ಮದ ದದ್ದು", "mr": "त्वचेवर पुरळ", "ta": "தோல் தடிப்பு"},
    "high_fever": {"en": "high fever", "hi": "तेज़ बुखार", "kn": "ಹೆಚ್ಚಿನ ಜ್ವರ", "mr": "जास्त ताप", "ta": "அதிக காய்ச்சல்"},
    "dizziness": {"en": "dizziness", "hi": "चक्कर आना", "kn": "ತಲೆತಿರುಗುವಿಕೆ", "mr": "चक्कर येणे", "ta": "தலைச்சுற்றல்"},
    "vomiting": {"en": "vomiting", "hi": "उल्टी", "kn": "ವಾಂತಿ", "mr": "उलटी", "ta": "வாந்தி"},
    "general_worsening": {
        "en": "symptoms get worse",
        "hi": "तबीयत बिगड़े",
        "kn": "ಲಕ್ಷಣಗಳು ಹೆಚ್ಚಾದರೆ",
        "mr": "त्रास वाढला",
        "ta": "அறிகுறிகள் அதிகரித்தால்",
    },
}

_FLAG_JOIN = {"en": " or ", "hi": " या ", "kn": " ಅಥವಾ ", "mr": " किंवा ", "ta": " அல்லது "}

_FLAG_LINE = {
    "en": "Come back to the clinic immediately if you have {bits}.",
    "hi": "अगर {bits} हो तो तुरंत क्लिनिक वापस आएँ।",
    "kn": "{bits} ಕಂಡರೆ ತಕ್ಷಣ ಕ್ಲಿನಿಕ್‌ಗೆ ಹಿಂತಿರುಗಿ.",
    "mr": "{bits} दिसल्यास ताबडतोब क्लिनिकमध्ये या.",
    "ta": "{bits} இருந்தால் உடனே மருத்துவமனைக்கு திரும்புங்கள்.",
}

_CODE_HINTS = (
    ("chest_pain", re.compile(r"chest\s+pain", re.I)),
    ("breathing_trouble", re.compile(r"breath|shortness|\bsaans\b", re.I)),
    ("skin_rash", re.compile(r"skin\s+rash|\brash\b", re.I)),
    ("high_fever", re.compile(r"high\s+fever|\bjwara\b", re.I)),
    ("dizziness", re.compile(r"dizz|\bchakkar\b", re.I)),
    ("vomiting", re.compile(r"vomit", re.I)),
    (
        "general_worsening",
        re.compile(r"worsen|kuch\s+ho|dikkat|problem\s+ho|come\s+back|wapas\s+aana|return", re.I),
    ),
)

_NAMES = {
    "Azithromycin": {"hi": "एज़िथ्रोमाइसिन", "kn": "ಅಜಿತ್ರೊಮೈಸಿನ್", "mr": "अॅझिथ्रोमायसिन", "ta": "அசித்ரோமைசின்"},
    "Paracetamol": {"hi": "पैरासिटामोल", "kn": "ಪ್ಯಾರಸಿಟಮಾಲ್", "mr": "पॅरासिटामॉल", "ta": "பாராசிட்டமால்"},
    "Metformin": {"hi": "मेटफॉर्मिन", "kn": "ಮೆಟ್ಫಾರ್ಮಿನ್", "mr": "मेटफॉर्मिन", "ta": "மெட்ஃபார்மின்"},
    "Amlodipine": {"hi": "एम्लोडिपिन", "kn": "ಅಮ್ಲೋಡಿಪಿನ್", "mr": "अ‍ॅम्लोडिपिन", "ta": "அம்லோடிபின்"},
    "Amoxicillin": {"hi": "एमोक्सिसिलिन", "kn": "ಅಮಾಕ್ಸಿಸಿಲಿನ್", "mr": "अमोक्सिसिलिन", "ta": "அமோக்சிசிலின்"},
    "Pantoprazole": {"hi": "पैंटोप्राज़ोल", "kn": "ಪ್ಯಾಂಟೊಪ್ರಜೋಲ್", "mr": "पँटोप्राझोल", "ta": "பான்டோபிரசோல்"},
    "Clonazepam": {"hi": "क्लोनाज़ेपम", "kn": "ಕ್ಲೋನಾಜೆಪಾಮ್", "mr": "क्लोनाझेपाम", "ta": "குளோனாசெபம்"},
}


def _lang(language: str) -> str:
    return language if language in LANGUAGE_LABELS else "en"


def _drug_name(name: str, language: str) -> str:
    if language == "en":
        return name
    return _NAMES.get(name, {}).get(language, name)


def _join(parts: list[str]) -> str:
    return " ".join(part for part in parts if part).strip()


def _duration_label(days: int | None, language: str, as_needed: bool) -> str:
    if as_needed or not days:
        return ""
    labels = {
        "en": f"for {days} days",
        "hi": f"{days} दिन तक",
        "kn": f"{days} ದಿನ",
        "mr": f"{days} दिवस",
        "ta": f"{days} நாட்கள்",
    }
    return labels[language]


def _instruction(med: dict, language: str) -> str:
    language = _lang(language)
    name = _drug_name(med["name"], language)
    strength = med.get("strength") or ""
    dose = _DOSE[language]
    meal = _MEALS[language].get(med.get("meal_timing") or "UNKNOWN", "")
    times = _TIMES[language]
    slots = []
    if med.get("morning"):
        slots.append(times["morning"])
    if med.get("afternoon"):
        slots.append(times["afternoon"])
    if med.get("night"):
        slots.append(times["night"])
    when = ", ".join(slots)
    duration = _duration_label(med.get("duration_days"), language, bool(med.get("as_needed")))

    if med.get("as_needed"):
        reason_key = (med.get("as_needed_reason") or "as needed").lower()
        localized = _REASONS.get(reason_key, {}).get(language, med.get("as_needed_reason") or "needed")
        return _join([name, strength, _SOS_LINE[language].format(reason=localized)]) + "."

    take = {"en": "Take", "hi": "लें", "kn": "ತೆಗೆದುಕೊಳ್ಳಿ", "mr": "घ्या", "ta": "எடுத்துக்கொள்ளுங்கள்"}[language]
    if language == "en":
        return _join(["Take", dose, "of", name, strength, when, meal, duration]) + "."
    return _join([when, meal, name, strength, dose, take, duration]) + "."


def _infer_codes(symptom: str | None) -> list[str]:
    if not symptom:
        return []
    specific = [code for code, pattern in _CODE_HINTS if code != "general_worsening" and pattern.search(symptom)]
    if specific:
        return specific
    if _CODE_HINTS[-1][1].search(symptom):
        return ["general_worsening"]
    return []


def _red_flag_text(symptom: str | None, language: str, codes: list[str] | None = None) -> str | None:
    language = _lang(language)
    chosen = codes or _infer_codes(symptom)
    if chosen == ["general_worsening"]:
        general = {
            "en": "Come back to the clinic immediately if symptoms get worse.",
            "hi": "कुछ भी तकलीफ हो तो तुरंत क्लिनिक वापस आएँ।",
            "kn": "ಏನಾದರೂ ತೊಂದರೆಯಾದರೆ ತಕ್ಷಣ ಕ್ಲಿನಿಕ್‌ಗೆ ಹಿಂತಿರುಗಿ.",
            "mr": "काही त्रास वाढल्यास ताबडतोब क्लिनिकमध्ये या.",
            "ta": "அறிகுறிகள் அதிகரித்தால் உடனே மருத்துவமனைக்கு திரும்புங்கள்.",
        }
        return general[language]
    if chosen:
        bits = _FLAG_JOIN[language].join(_FLAG_BITS[code][language] for code in chosen if code in _FLAG_BITS)
        if bits:
            return _FLAG_LINE[language].format(bits=bits)
    if not symptom:
        return None
    lines = {
        "en": f"Come back to the clinic immediately if {symptom}.",
        "hi": f"अगर {symptom} हो तो तुरंत क्लिनिक वापस आएँ।",
        "kn": f"{symptom} ಕಂಡರೆ ತಕ್ಷಣ ಕ್ಲಿನಿಕ್‌ಗೆ ಹಿಂತಿರುಗಿ.",
        "mr": f"{symptom} दिसल्यास ताबडतोब क्लिनिकमध्ये या.",
        "ta": f"{symptom} இருந்தால் உடனே மருத்துவமனைக்கு திரும்புங்கள்.",
    }
    return lines[language]


def _intro(patient_name: str | None, language: str) -> str:
    language = _lang(language)
    who = patient_name or ""
    lines = {
        "en": _join([who + "," if who else "", "Your doctor has explained these medicines. Please follow them exactly."]),
        "hi": _join([who + "," if who else "", "डॉक्टर की सलाह से ये दवाइयाँ इसी तरह लें।"]),
        "kn": _join([who + "," if who else "", "ವೈದ್ಯರು ಹೇಳಿದಂತೆ ಈ ಔಷಧಿಗಳನ್ನು ತೆಗೆದುಕೊಳ್ಳಿ."]),
        "mr": _join([who + "," if who else "", "डॉक्टरांनी सांगितल्याप्रमाणे ही औषधे घ्या."]),
        "ta": _join([who + "," if who else "", "மருத்துவர் சொன்னபடி இந்த மருந்துகளை எடுத்துக்கொள்ளுங்கள்."]),
    }
    return lines[language].strip()


def _qty_form(med: dict, language: str) -> str:
    quantity = int(med.get("quantity") or med.get("dose_per_intake") or 1)
    return f"{quantity} {_FORMS[language]}"


def _when(med: dict, language: str) -> str:
    times = _TIMES[language]
    slots = []
    if med.get("morning"):
        slots.append(times["morning"])
    if med.get("afternoon"):
        slots.append(times["afternoon"])
    if med.get("night"):
        slots.append(times["night"])
    return ", ".join(slots)


def _reason(med: dict, language: str) -> str:
    key = (med.get("as_needed_reason") or "as needed").lower()
    return _REASONS.get(key, {}).get(language) or safe_translate(med.get("as_needed_reason") or "needed", language)


def _daily_line(med: dict, language: str) -> str:
    name = _drug_name(med["name"], language)
    strength = med.get("strength") or ""
    label = f"{name} ({strength})" if strength else name
    parts = [_qty_form(med, language), _when(med, language), _MEALS[language].get(med.get("meal_timing") or "", "")]
    duration = _duration_label(med.get("duration_days"), language, False)
    if duration:
        parts.append(duration)
    detail = ", ".join(part for part in parts if part)
    return f"{label} — {detail}."


def _sos_line(med: dict, language: str) -> str:
    name = _drug_name(med["name"], language)
    strength = med.get("strength") or ""
    label = f"{name} ({strength})" if strength else name
    meal = _MEALS[language].get(med.get("meal_timing") or "IRRESPECTIVE_OF_FOOD", "")
    take = {"en": "Take", "hi": "लें", "kn": "ತೆಗೆದುಕೊಳ್ಳಿ", "mr": "घ्या", "ta": "எடுத்துக்கொள்ளுங்கள்"}[language]
    only = {
        "en": "ONLY when",
        "hi": "सिर्फ जब",
        "kn": "ಬಂದಾಗ ಮಾತ್ರ",
        "mr": "फक्त तेव्हा",
        "ta": "இருந்தால் மட்டும்",
    }[language]
    return f"{label} — {take} {_qty_form(med, language)} {only} {_reason(med, language)}, {meal}."


def _localize_general(items: list[str], language: str) -> list[str]:
    localized: list[str] = []
    for item in items:
        matched = [phrases[language] for pattern, phrases in _GENERAL_PHRASES if pattern.search(item)]
        if matched:
            for line in matched:
                if line not in localized:
                    localized.append(line)
            continue
        translated = safe_translate(item, language)
        if translated and translated not in localized:
            localized.append(translated if translated.endswith((".", "।")) else f"{translated}.")
    return localized


def build_patient_content(
    patient_name: str | None,
    language: str,
    medications: list[dict],
    red_flag_symptom: str | None,
    red_flag_codes: list[str] | None = None,
    general_instructions: list[str] | None = None,
) -> dict:
    language = _lang(language)
    intro = _intro(patient_name, language)
    daily = [med for med in medications if not med.get("as_needed")]
    sos = [med for med in medications if med.get("as_needed")]
    daily_lines = [_daily_line(med, language) for med in daily]
    sos_lines = [_sos_line(med, language) for med in sos]
    general_lines = _localize_general(general_instructions or [], language)
    red_flag_text = _red_flag_text(red_flag_symptom, language, red_flag_codes)

    sections = []
    spoken = [intro]
    if daily_lines:
        sections.append({"id": "daily", "title": _SECTION["daily"][language], "lines": daily_lines})
        spoken.extend(["", _SECTION["daily"][language], *daily_lines])
    if sos_lines:
        sections.append({"id": "sos", "title": _SECTION["sos"][language], "lines": sos_lines})
        spoken.extend(["", _SECTION["sos"][language], *sos_lines])
    if general_lines:
        sections.append({"id": "general", "title": _SECTION["general"][language], "lines": general_lines})
        spoken.extend(["", _SECTION["general"][language], *general_lines])
    if red_flag_text:
        sections.append(
            {"id": "warning", "title": _SECTION["warning"][language], "lines": [red_flag_text]}
        )
        spoken.extend(["", red_flag_text])

    localized_meds = []
    for med, instruction in (
        [(med, _daily_line(med, language)) for med in daily]
        + [(med, _sos_line(med, language)) for med in sos]
    ):
        meal_key = med.get("meal_timing") or "UNKNOWN"
        localized_meds.append(
            {
                "name": med["name"],
                "strength": med.get("strength"),
                "morning": int(med.get("morning") or 0),
                "afternoon": int(med.get("afternoon") or 0),
                "night": int(med.get("night") or 0),
                "meal_timing": meal_key,
                "meal_label": _MEALS[language].get(meal_key, ""),
                "duration_days": med.get("duration_days"),
                "duration_label": _duration_label(med.get("duration_days"), language, bool(med.get("as_needed"))),
                "as_needed": bool(med.get("as_needed")),
                "as_needed_reason": med.get("as_needed_reason"),
                "instruction": instruction,
            }
        )
    script = "\n".join(spoken).strip()
    return {
        "patient_script_local": script,
        "localized_card": {
            "patient_name": patient_name,
            "language": language,
            "language_label": LANGUAGE_LABELS[language],
            "intro": intro,
            "medications": localized_meds,
            "daily_medicines": daily_lines,
            "sos_medicines": sos_lines,
            "general_instructions": general_lines,
            "red_flag_text": red_flag_text,
            "sections": sections,
            "lines": [line for line in spoken if line],
        },
    }
