"""Deterministic Hinglish, Kanglish, and English clinical parser.

No LLM is called. A missed duration, an empty schedule, or a low-confidence
drug match forces the doctor-confirmation gate.
"""

from __future__ import annotations

import re

from drug_matcher import matcher

NUMBER_WORDS = {
    "ek": 1,
    "one": 1,
    "do": 2,
    "two": 2,
    "teen": 3,
    "theen": 3,
    "three": 3,
    "chaar": 4,
    "char": 4,
    "four": 4,
    "paanch": 5,
    "panch": 5,
    "five": 5,
    "chhe": 6,
    "che": 6,
    "chhah": 6,
    "six": 6,
    "saat": 7,
    "sat": 7,
    "saad": 7,
    "seven": 7,
    "aath": 8,
    "ath": 8,
    "eight": 8,
    "nau": 9,
    "nine": 9,
    "das": 10,
    "ten": 10,
}

_NUM = r"(?:\d+|ek|one|do|two|teen|theen|three|chaar|char|four|paanch|panch|five|chhe|che|chhah|six|saat|sat|saad|seven|aath|ath|eight|nau|nine|das|ten)"
_WEEK = re.compile(rf"\b({_NUM})\s*(?:weeks|week|hafte|hafta|hafton|vaara)\b", re.I)
_DAY = re.compile(rf"\b({_NUM})\s*(?:days|day|din|dina|dino|divas|roju|rojulugu)\b", re.I)

_SOS = re.compile(
    r"\bonly\s+when\b|\bonly\s+if\b|\bwhen\s+needed\b|\bas\s+needed\b|\bsos\b|\bprn\b|"
    r"\bsirf\b|bukhar\s+aane\s+par|bukhar\s+ho\s+toh|dard\s+ho\s+toh|"
    r"if\s+you\s+have\s+fever|\bfor\s+fever\b|\bfor\s+pain\b|"
    r"if\s+fever|if\s+pain|jab\s+bukhar|jab\s+dard",
    re.I,
)

_SCHEDULE_PATTERNS: list[tuple[re.Pattern[str], tuple[int, int, int]]] = [
    (re.compile(r"\b1-1-1\b|\btds\b|\btid\b|\bthrice\b|\bteen\s+baar\b", re.I), (1, 1, 1)),
    (
        re.compile(
            r"\b1-0-1\b|\bbd\b|\bbid\b|\bsubah\s+aur\s+raat\b|\bsubah\s+shaam\b|"
            r"\bsubah\s+aur\s+shaam\b|\bbelig+e\s+mattu\s+ratri\b|\btwice\b|\btwice\s+daily\b",
            re.I,
        ),
        (1, 0, 1),
    ),
    (re.compile(r"\b1-1-0\b", re.I), (1, 1, 0)),
    (re.compile(r"\b0-1-1\b", re.I), (0, 1, 1)),
    (re.compile(r"\b1-0-0\b|\bod\b|\bonce\s+daily\b|\bonce\s+a\s+day\b", re.I), (1, 0, 0)),
    (re.compile(r"\b0-1-0\b", re.I), (0, 1, 0)),
    (re.compile(r"\b0-0-1\b|\bhs\b", re.I), (0, 0, 1)),
]

_MORNING = re.compile(r"\bmorning\b|\bsubah\b|\bsavere\b|\bbelig+e\b|\bbreakfast\b", re.I)
_AFTERNOON = re.compile(r"\bafternoon\b|\bdopahar\b|\bdupahar\b|\bmadhyah?na\b|\blunch\b", re.I)
_NIGHT = re.compile(
    r"\bnight\b|\braat\b|\brat[r]?i\b|\bshaam\b|\bbedtime\b|\bdinner\b|"
    r"\bsone\s+se\s+pehle\b|\bsone\s+se\s+pahle\b",
    re.I,
)

_EMPTY = re.compile(r"khali\s+pet|khali\s+hott(?:e|ige)|empty\s+stomach|khali\s+pet\s+pe", re.I)
_BEFORE = re.compile(
    r"khane\s+se\s+pehle|oota\s+munche|before\s+(?:food|breakfast|lunch|dinner|meals?)|\bac\b",
    re.I,
)
_AFTER = re.compile(
    r"kha+ne\s+ke\s+ba+d|oota\s+aada\s+mele|after\s+(?:food|breakfast|lunch|dinner|meals?)|\bpc\b",
    re.I,
)
_IRRESPECTIVE = re.compile(
    r"irrespective\s+of\s+food|with\s+or\s+without\s+food|\banytime\b|"
    r"khane\s+ka\s+koi\s+farak\s+nahi|bina\s+khane\s+ke\s+bhi|kabhi\s+bhi",
    re.I,
)

_WARNING_PATTERNS = [
    re.compile(r"[^.?!]*\bcome\s+back\b[^.?!]*", re.I),
    re.compile(r"\breturn\s+immediately\b[^.?!]*", re.I),
    re.compile(r"\bgo\s+to\s+the\s+clinic\b[^.?!]*", re.I),
    re.compile(r"(?:^|(?<=[.?!]\s))\s*if\s+you\s+(?:have|feel)\b[^.?!]*", re.I),
    re.compile(r"\bagar\b[^.?!]*?\bto+h?\b[^.?!]*", re.I),
    re.compile(r"\bjwara\b[^.?!]*", re.I),
    re.compile(r"\bkuch\s+(?:ho|dikat|dikkat)\b[^.?!]*", re.I),
    re.compile(r"\bagar\s+problem\s+ho\b[^.?!]*", re.I),
    re.compile(r"\bif\s+symptoms\s+worsen\b[^.?!]*", re.I),
    re.compile(r"\b(?:chakkar|saans)\b[^.?!]{0,80}?\b(?:dikhana|aana|banni)\b", re.I),
    re.compile(r"\bturant\b[^.?!]*\b(?:wapas|vapas|vaapas)\s+aana\b", re.I),
]
_FLAG_CODES = (
    ("chest_pain", re.compile(r"chest\s+pain", re.I)),
    ("breathing_trouble", re.compile(r"breath(?:ing)?|shortness|\bsaans\b", re.I)),
    ("skin_rash", re.compile(r"skin\s+rash|\brash\b", re.I)),
    ("high_fever", re.compile(r"high\s+fever|\bjwara\b", re.I)),
    ("dizziness", re.compile(r"dizz|\bchakkar\b", re.I)),
    ("vomiting", re.compile(r"vomit", re.I)),
)

_GENERAL_PATTERNS = [
    re.compile(r"\b(?:drink|piyo|pijiye)\b[^.?!]{0,80}\b(?:water|paani|pani)\b[^.?!]*", re.I),
    re.compile(r"\b(?:warm|garam|garm)\s+(?:water|paani|pani)\b[^.?!]*", re.I),
    re.compile(r"\b(?:take\s+rest|get\s+rest|aaram|aram)\b[^.?!]*", re.I),
    re.compile(r"\bavoid\b[^.?!]*", re.I),
    re.compile(r"\b(?:oily|fried|steam|gargle)\b[^.?!]*", re.I),
    re.compile(r"\bcomplete\s+(?:the\s+)?(?:full\s+)?course\b[^.?!]*", re.I),
    re.compile(r"\bfollow[\s-]*up\b[^.?!]*", re.I),
    re.compile(r"\bdo\s+not\s+stop\b[^.?!]*", re.I),
    re.compile(r"\bcheck\s+(?:your\s+)?(?:blood\s+)?sugar\b[^.?!]*", re.I),
    re.compile(r"\b(?:paani|pani)\b[^.?!]{0,40}", re.I),
]

_PATIENT = re.compile(r"\b([A-Za-z]{2,}(?:\s+[A-Za-z]{2,})?)\s+(ji|devi|avare)\b", re.I)
_STRENGTH = re.compile(r"(\d+(?:\.\d+)?)\s*(mg|mcg|g|ml|iu|%)?", re.I)


_REMOVE = re.compile(r"\b(?:hata\s+do|hata\s+dena|cancel|remove|mat\s+do)\b", re.I)
_DURATION_CORRECTION = re.compile(
    r"\b(?:weight\s+note|wait\s+not)\s+(\d+)\s+(?:days?|din|dina)\s+make\s+it\s+(\d+)\s+(?:days?|din|dina)\b",
    re.I,
)
_NUMERIC_NEGATION = re.compile(r"\b\d+\s+(?:nahi|nahin|not)\s+\d+\b", re.I)
_REPLACEMENT = re.compile(
    r"(?:ruko|wait|sorry).{0,48}?(?:ye\s+)?(?:nahi|nahin|not)\b|\bki\s+jagah\b|\binstead\b",
    re.I,
)
_NEGATED_TAIL = re.compile(r"\s*(?:nahi|nahin|not)\b", re.I)


def clean_asr_transcript(transcript: str) -> str:
    """Undo Whisper's comma spam and the Hinglish mishearings clinics actually get."""
    text = transcript or ""
    text = re.sub(r"\bdolos?\s*,?\s*x[-\s]?50\b", "Dolo 650", text, flags=re.I)
    text = re.sub(r"\bdolo\s*six\s*fifty\b", "Dolo 650", text, flags=re.I)
    text = re.sub(
        r"\b([A-Z][A-Za-z\-]{3,})\s*,?\s*(?i:paanch\s*sau|panso|aansu)\b",
        r"\1 500",
        text,
    )
    text = re.sub(r"(?<=\w)\s*,\s*(?=\w)", " ", text)
    text = re.sub(r"^(\s*[A-Za-z]{2,})\s+(?:chi|jee)\b", r"\1 ji", text, count=1, flags=re.I)
    text = re.sub(r"\bmukhar\b", "bukhar", text, flags=re.I)
    text = re.sub(r"\bbukar\b", "bukhar", text, flags=re.I)
    text = re.sub(r"\banupar\b", "aane par", text, flags=re.I)
    text = re.sub(r"\baane\s*par\b", "aane par", text, flags=re.I)
    text = re.sub(
        r"\bsaans\s*(?:bhune|phulne|fulne)\s*lag[ei]\b",
        "saans phoolne lage",
        text,
        flags=re.I,
    )
    text = re.sub(r"\blini\s*hai\b", "leni hai", text, flags=re.I)
    text = re.sub(r"\bturan\b", "turant", text, flags=re.I)
    text = re.sub(r"\bvapas\s*aajan\s*hai\b", "wapas aana", text, flags=re.I)
    text = re.sub(
        r"\b([A-Za-z]{2,}\s+(?:ji|devi|avare))\s+(?:\d+\s+)?\1\b",
        r"\1",
        text,
        flags=re.I,
    )
    text = re.sub(r"\b(?:pahendi|pandi|pan\s*di)\b", "Pan-D", text, flags=re.I)
    text = re.sub(r"\bkhadi\s+pe\s*\d*\b", "khali pet", text, flags=re.I)
    text = re.sub(r"\bkhali\s+pe\s*\d*\b", "khali pet", text, flags=re.I)
    text = re.sub(r"\bkhali\s+pait\b", "khali pet", text, flags=re.I)
    text = re.sub(r"\bsaad\s+pe\s*\d*\s*nu\b", "7 din", text, flags=re.I)
    text = re.sub(r"\b(?:saad|sat)\s+din\b", "7 din", text, flags=re.I)
    text = re.sub(r"\bkarath\b", "raat", text, flags=re.I)
    text = re.sub(r"\braath\b", "raat", text, flags=re.I)
    text = re.sub(r"\brath\b", "raat", text, flags=re.I)
    text = re.sub(r"\bsohne\s+se\s+pehle\b", "sone se pehle", text, flags=re.I)
    text = re.sub(r"\bsone\s+se\s+pahle\b", "sone se pehle", text, flags=re.I)
    text = re.sub(r"\b(?:havar|aggar)\b", "agar", text, flags=re.I)
    text = re.sub(r"\bdawa\s+bhand\s+kar\s+ki\b", "dawa band karke", text, flags=re.I)
    text = re.sub(r"\bdawa\s+band\s+kar\s+ke\b", "dawa band karke", text, flags=re.I)
    spoken = (
        r"ek|do|teen|theen|chaar|char|paanch|panch|chhe|che|chhah|saat|sat|saad|aath|ath|nau|das"
    )
    text = re.sub(
        rf"\b({spoken})\s+(din|dina|dino|days|day)\b",
        lambda match: f"{NUMBER_WORDS[match.group(1).lower()]} {match.group(2)}",
        text,
        flags=re.I,
    )
    text = re.sub(
        rf"\b(khali pet|kha+ne ke ba+d|khane se pehle|subah|raat)\s+({spoken})\b",
        lambda match: f"{match.group(1)} {NUMBER_WORDS[match.group(2).lower()]}",
        text,
        flags=re.I,
    )
    return re.sub(r"\s+", " ", text).strip()


def parse_prescription(transcript: str, language: str = "hi") -> dict:
    text = clean_asr_transcript((transcript or "").strip())
    patient_name = _patient_name(text)
    red_flag, red_flag_codes = _red_flag(text)
    general_instructions, general_spans = _general_instructions(text)
    # Warnings and lifestyle lines are removed before drug detection so words
    # like "breathing" or "water" cannot become phantom medicines.
    drug_text = _mask_spans(text, _warning_spans(text) + general_spans)
    found = matcher.find_in_text(drug_text)
    hits, corrections, drug_text = resolve_self_corrections(drug_text, found)
    clause_ends = {
        id(hit): found[index + 1]["start"] if index + 1 < len(found) else len(drug_text)
        for index, hit in enumerate(found)
    }

    medications: list[dict] = []
    warnings: list[str] = []
    for index, hit in enumerate(hits):
        clause_end = clause_ends.get(id(hit), len(drug_text))
        clause = drug_text[hit["end"] : clause_end]
        medication, notes = _medication_from_clause(index, hit, clause)
        medications.append(medication)
        corrections.extend(notes)
        if medication["lasa_warning"]:
            warnings.append(medication["lasa_warning"])

    warnings.extend(_duplicate_salt_warnings(medications))

    if red_flag:
        warnings.append(f"Red flag: ask the patient to return if {red_flag}.")

    requires = any(med["missing_fields"] for med in medications)
    if medications:
        overall = round(sum(med["confidence"] for med in medications) / len(medications), 2)
    else:
        overall = 0.0

    return {
        "transcript": text,
        "patient_name": patient_name,
        "medications": medications,
        "warnings": warnings,
        "requires_doctor_confirmation": requires,
        "red_flag_symptom": red_flag,
        "red_flag_codes": red_flag_codes,
        "general_instructions": general_instructions,
        "overall_confidence": overall,
        "mode": "local_deterministic",
        "language": language or "hi",
        "corrections_applied": corrections,
    }


def resolve_self_corrections(text: str, hits: list[dict]) -> tuple[list[dict], list[str], str]:
    """Drop medicines a doctor replaced or cancelled, and apply duration corrections."""
    notes: list[str] = []
    for match in _DURATION_CORRECTION.finditer(text):
        notes.append(
            f"Self-correction detected: updated duration from {match.group(1)} to {match.group(2)} days"
        )
    removed: set[int] = set()
    for index, hit in enumerate(hits):
        nxt = hits[index + 1]["start"] if index + 1 < len(hits) else len(text)
        between = text[hit["end"] : nxt]
        if index + 1 < len(hits) and _is_replacement(between):
            removed.add(index)
            notes.append(
                f"Self-correction detected: replaced {hit['drug']['name']} with {hits[index + 1]['drug']['name']}"
            )
            continue
        if _REMOVE.search(between):
            removed.add(index)
            notes.append(f"Self-correction detected: removed {hit['drug']['name']}")
    kept = [hit for index, hit in enumerate(hits) if index not in removed]
    return kept, notes, text


def _is_replacement(between: str) -> bool:
    if _DURATION_CORRECTION.search(between):
        return False
    if re.search(r"\b(?:aur|and)\b", between, re.I):
        return False
    if _NUMERIC_NEGATION.search(between):
        return False
    return _REPLACEMENT.search(between) is not None


def _is_negated(text: str, end: int) -> bool:
    return _NEGATED_TAIL.match(text[end : end + 20]) is not None


def _salt_tokens(composition: str | None) -> list[str]:
    """Salt names inside a brand composition, ignoring strengths and pack text."""
    text = re.sub(r"\([^)]*\)", " ", composition or "")
    text = re.sub(r"\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu|%)", " ", text, flags=re.I)
    found: list[str] = []
    for part in re.split(r"\s*\+\s*", text):
        part = re.sub(r"\s+", " ", part).strip(" -")
        if len(part) < 3:
            continue
        key = part.lower()
        key = {"amoxycillin": "amoxicillin", "acetaminophen": "paracetamol"}.get(key, key)
        label = "Vitamin D3" if key == "vitamin d3" else " ".join(
            word.upper() if word in {"d3", "ors"} else word.capitalize() for word in key.split()
        )
        if label not in found:
            found.append(label)
    return found


def _duplicate_salt_warnings(medications: list[dict]) -> list[str]:
    owners: dict[str, list[str]] = {}
    for medication in medications:
        source = medication.get("generic_composition") or medication.get("name") or ""
        for salt in _salt_tokens(source):
            owners.setdefault(salt, [])
            if medication["name"] not in owners[salt]:
                owners[salt].append(medication["name"])
    warnings = []
    for salt, names in owners.items():
        if len(names) < 2:
            continue
        joined = " and ".join(names)
        warnings.append(f"Duplicate {salt}: {joined} both contain {salt}.")
    return warnings


def _align_composition(composition: str | None, drug_name: str, strength: str | None) -> str | None:
    if composition and " + " in composition:
        return composition
    salt = drug_name
    if composition:
        salt = re.sub(r"\s*\([^)]*\)", "", composition).strip() or drug_name
    if strength:
        return f"{salt} ({strength})"
    return composition or drug_name


def _patient_name(text: str) -> str | None:
    match = _PATIENT.search(text)
    if not match:
        return None
    given = " ".join(part.capitalize() for part in match.group(1).split())
    honorific = match.group(2).lower()
    return f"{given} {honorific}"


def _warning_spans(text: str) -> list[tuple[int, int]]:
    spans: list[tuple[int, int]] = []
    for pattern in _WARNING_PATTERNS:
        spans.extend(match.span() for match in pattern.finditer(text))
    spans.sort()
    merged: list[tuple[int, int]] = []
    for start, end in spans:
        if merged and start <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(merged[-1][1], end))
        else:
            merged.append((start, end))
    return merged


def _mask_spans(text: str, spans: list[tuple[int, int]]) -> str:
    chars = list(text)
    for start, end in spans:
        for index in range(start, min(end, len(chars))):
            chars[index] = " "
    return "".join(chars)


def _mask_warning_clauses(text: str) -> str:
    return _mask_spans(text, _warning_spans(text))


def _general_instructions(text: str) -> tuple[list[str], list[tuple[int, int]]]:
    blocked = _warning_spans(text)
    raw: list[tuple[int, int]] = []
    for pattern in _GENERAL_PATTERNS:
        for match in pattern.finditer(text):
            start, end = match.span()
            if any(not (end <= left or start >= right) for left, right in blocked):
                continue
            raw.append((start, end))
    raw.sort()
    merged: list[tuple[int, int]] = []
    for start, end in raw:
        if merged and start <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(merged[-1][1], end))
        else:
            merged.append((start, end))
    lines = []
    for start, end in merged:
        line = re.sub(r"\s+", " ", text[start:end]).strip(" .,;")
        if line and line.lower() not in {item.lower() for item in lines}:
            lines.append(line)
    return lines, merged


def _readable_warning(span: str) -> str:
    felt = re.search(r"\bif\s+you\s+(?:have|feel)\s+(.+)", span, re.I)
    if felt and felt.group(1).strip(" .,;"):
        return felt.group(1).strip(" .,;")
    happens = re.search(r"\bif\s+(.+?)\s+happens\b", span, re.I)
    if happens and happens.group(1).strip(" .,;"):
        return happens.group(1).strip(" .,;")
    conditional = re.search(r"\bagar\s+(.+?)\s+to+h?\b", span, re.I)
    if conditional and conditional.group(1).strip(" .,;"):
        return conditional.group(1).strip(" .,;")
    return span


def _flag_codes(text: str) -> list[str]:
    codes = [code for code, pattern in _FLAG_CODES if pattern.search(text)]
    if not codes:
        codes.append("general_worsening")
    return codes


def _red_flag(text: str) -> tuple[str | None, list[str]]:
    spans = _warning_spans(text)
    if not spans:
        return None, []
    pieces = [_readable_warning(re.sub(r"\s+", " ", text[start:end]).strip(" .,;")) for start, end in spans]
    symptom = ". ".join(piece for piece in pieces if piece)
    if not symptom:
        return None, []
    return symptom, _flag_codes(symptom)


def _medication_from_clause(index: int, hit: dict, clause: str) -> tuple[dict, list[str]]:
    drug = hit["drug"]
    morning, afternoon, night, schedule_note = _schedule(clause)
    as_needed, reason = _as_needed(clause)
    meal, meal_note = _meal(clause)
    if as_needed and meal == "UNKNOWN":
        meal = "IRRESPECTIVE_OF_FOOD"
    duration, duration_note = _duration_days(clause)
    strength, strength_note = _strength(clause, drug.get("default_strength"))
    confidence = float(hit["confidence"])
    notes = [note for note in (strength_note, duration_note, meal_note, schedule_note) if note]

    missing: list[str] = []
    if confidence < 0.85:
        missing.append("name")
    if not as_needed:
        if duration is None:
            missing.append("duration_days")
        if morning == afternoon == night == 0:
            missing.append("schedule")

    composition = _align_composition(hit.get("generic_composition"), drug["name"], strength)

    return {
        "id": f"med_{index + 1}",
        "name": drug["name"],
        "strength": strength,
        "morning": morning,
        "afternoon": afternoon,
        "night": night,
        "as_needed": as_needed,
        "as_needed_reason": reason,
        "meal_timing": meal,
        "duration_days": duration,
        "confidence": confidence,
        "missing_fields": missing,
        "lasa_warning": matcher.lasa_warning(drug),
        "generic_composition": composition,
        "verified_in_indian_db": bool(hit.get("verified_in_indian_db")),
        "suggested_match": hit.get("suggested_match"),
        "suggested_composition": hit.get("suggested_composition"),
        "suggestions": list(hit.get("suggestions") or []),
    }, notes


def _schedule(clause: str) -> tuple[int, int, int, str | None]:
    events: list[tuple[int, str, tuple[int, int, int] | int]] = []
    blocked: list[tuple[int, int]] = []
    for pattern, slots in _SCHEDULE_PATTERNS:
        for match in pattern.finditer(clause):
            if _is_negated(clause, match.end()):
                blocked.append(match.span())
            else:
                events.append((match.start(), "set", slots))
    for pattern, slot in ((_MORNING, 0), (_AFTERNOON, 1), (_NIGHT, 2)):
        for match in pattern.finditer(clause):
            if any(start <= match.start() < end for start, end in blocked):
                continue
            if _is_negated(clause, match.end()):
                events.append((match.start(), "clear", slot))
            else:
                events.append((match.start(), "on", slot))
    events.sort(key=lambda item: item[0])
    state = [0, 0, 0]
    first: tuple[int, int, int] | None = None
    for _pos, kind, payload in events:
        if kind == "set":
            state = list(payload)  # type: ignore[arg-type]
        elif kind == "on":
            state[int(payload)] = 1
        else:
            state[int(payload)] = 0
        if first is None:
            first = (state[0], state[1], state[2])
    final = (state[0], state[1], state[2])
    note = None
    if first is not None and first != final:
        note = "Self-correction detected: updated the daily schedule"
    return final[0], final[1], final[2], note


def _as_needed(clause: str) -> tuple[bool, str | None]:
    match = _SOS.search(clause)
    if not match:
        return False, None
    # Stay inside the SOS phrase so a later red flag ("chest pain") does not relabel a fever dose.
    window = clause[match.start() : match.end() + 60].lower()
    fever = re.search(r"fever|bukhar|jwara", window) is not None
    body_pain = re.search(r"body\s+pain|badan", window) is not None
    pain = re.search(r"\bpain\b|\bdard\b", window) is not None and "chest" not in window
    if fever and (body_pain or "body" in window):
        return True, "fever or body pain"
    if re.search(r"\bcomes\b", window) and fever:
        return True, "fever"
    if fever:
        return True, "fever"
    if re.search(r"headache|sir\s*dard|sar\s*dard", window):
        return True, "headache"
    if re.search(r"acidity|tezab|\bgas\b", window):
        return True, "acidity"
    if re.search(r"vomit|ulti", window):
        return True, "vomiting"
    if pain or body_pain:
        return True, "pain"
    return True, "as needed"


def _meal(clause: str) -> tuple[str, str | None]:
    found: list[tuple[int, str]] = []
    for pattern, label in (
        (_EMPTY, "EMPTY_STOMACH"),
        (_BEFORE, "BEFORE_FOOD"),
        (_AFTER, "AFTER_FOOD"),
        (_IRRESPECTIVE, "IRRESPECTIVE_OF_FOOD"),
    ):
        for match in pattern.finditer(clause):
            if not _is_negated(clause, match.end()):
                found.append((match.start(), label))
    if not found:
        return "UNKNOWN", None
    found.sort()
    note = None
    if found[0][1] != found[-1][1]:
        note = f"Self-correction detected: updated meal timing to {found[-1][1]}"
    return found[-1][1], note


def _duration_days(clause: str) -> tuple[int | None, str | None]:
    found: list[tuple[int, int]] = []
    for match in _WEEK.finditer(clause):
        if not _is_negated(clause, match.end()):
            found.append((match.start(), _number(match.group(1)) * 7))
    for match in _DAY.finditer(clause):
        if not _is_negated(clause, match.end()):
            found.append((match.start(), _number(match.group(1))))
    if not found:
        return None, None
    found.sort()
    note = None
    if found[0][1] != found[-1][1]:
        note = f"Self-correction detected: updated duration to {found[-1][1]} days"
    return found[-1][1], note


def _number(token: str) -> int:
    if token.isdigit():
        return int(token)
    return NUMBER_WORDS[token.lower()]


def _strength(clause: str, default: str | None) -> tuple[str | None, str | None]:
    duration_spans = [match.span() for match in _WEEK.finditer(clause)]
    duration_spans += [match.span() for match in _DAY.finditer(clause)]

    def inside_duration(pos: int) -> bool:
        return any(start <= pos < end for start, end in duration_spans)

    found: list[tuple[int, str]] = []
    for match in _STRENGTH.finditer(clause):
        if inside_duration(match.start()) or _is_negated(clause, match.end()):
            continue
        value = match.group(1)
        unit = (match.group(2) or "mg").lower()
        if value.endswith(".0"):
            value = value[:-2]
        found.append((match.start(), f"{value}{unit}"))
    if not found:
        return default, None
    note = None
    if found[0][1] != found[-1][1]:
        note = f"Self-correction detected: updated strength to {found[-1][1]}"
    return found[-1][1], note
