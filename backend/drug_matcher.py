"""Indian drug matching: curated LASA list, then the offline market catalog."""

from __future__ import annotations

import gzip
import json
import re
import shutil
import sqlite3
from functools import lru_cache
from pathlib import Path

from rapidfuzz import fuzz, process

DATA_PATH = Path(__file__).resolve().parent / "data" / "drugs.json"
DB_PATH = Path(__file__).resolve().parent / "data" / "indian_drugs.db"
DB_GZ_PATH = Path(__file__).resolve().parent / "data" / "indian_drugs.db.gz"

# Words that must never be matched into a medicine name.
STOPWORDS = {
    "morning", "afternoon", "evening", "night", "bedtime", "subah", "savere",
    "dopahar", "dupahar", "madhyana", "madhyahna", "raat", "ratri", "shaam",
    "beligge", "belige", "mattu", "khane", "baad", "pehle", "khali", "pet",
    "hotte", "hottige", "din", "dina", "dino", "days", "day", "weeks", "week",
    "tablet", "tablets", "capsule", "capsules", "syrup", "doctor", "patient",
    "sample", "return", "immediately", "fever", "bukhar", "dard", "sirf",
    "aane", "needed", "before", "after", "food", "empty", "stomach", "oota",
    "aada", "mele", "munche", "avare", "devi", "turant", "wapas", "vaapas",
    "vapas", "aana", "dikhana", "jaasti", "aadre", "banni", "jwara", "saans",
    "phoolne", "lage", "chakkar", "aaye", "sone", "aur", "mein", "tak",
    "course", "warning", "signs", "blood", "pressure", "diabetes", "hai",
    "manjunath", "ramesh", "sunita", "vikram", "ravi", "consultation",
    "antibiotic", "hain", "lena", "lo", "ek", "do", "teen", "chaar", "paanch",
    "saat", "das", "three", "five", "seven", "ten", "only", "when", "with",
    "and", "the", "for", "par", "toh", "agar", "ko", "se", "ke", "ki", "ka",
    "one", "two", "ruko", "wait", "sorry", "nahi", "nahin", "not", "actually",
    "instead", "jagah", "kardo", "kar", "hata", "cancel", "remove", "mat",
    "ye", "this", "that", "please", "ji", "chest", "pain", "clinic",
    "leni", "hai", "ho", "to", "aajan", "skin", "rash", "dawa", "band",
    "karke", "bhand", "nu", "pe", "sleeping", "sleep", "meal", "meals",
    "breakfast", "lunch", "dinner", "take", "once", "twice", "thrice",
    "daily", "have", "feel", "come", "back", "hospital", "breathing",
    "breath", "shortness", "cough", "cold", "body", "headache", "dizzy",
    "weak", "water", "warm", "month", "months", "rest", "drink", "plenty",
    "avoid", "gargle", "steam", "oily", "follow", "course",
    "of", "in", "at", "to", "it", "on", "and", "or", "an", "from", "by",
    "time", "note", "make", "therapy", "medicine", "stop", "weight",
    "your", "this", "breakfast", "lunch", "dinner",
}

_FORM = re.compile(
    r"\b(?:tablets?|capsules?|syrups?|injections?|drops?|ointments?|creams?|"
    r"gels?|suspensions?|respules?|lotions?|powders?|solutions?|infusions?|"
    r"strip|bottle|pack|box|sachet|vial|ampoule|ampule)\b",
    re.I,
)
_PACK = re.compile(r"\b(?:strip|bottle|pack|box|sachet)\s+of\s+\d+\b", re.I)
_DOSE = re.compile(r"\b\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu|%)?\b", re.I)
_RELEASE = re.compile(r"\b(?:pr|sr|xr|er|cr|md|dt|ec|dsr|xl)\b", re.I)
_SALT_SPELLINGS = {
    "amoxicillin": "amoxycillin",
    "amoxycillin": "amoxicillin",
    "clavulanate": "clavulanic acid",
    "clavulanic acid": "amoxycillin clavulanic acid",
}
_SALT_PART = re.compile(r"([^+(]+?)\s*(?:\([^)]*\))?\s*(?:\+|$)")
_PREFERRED_PAIRS = (
    ("pantoprazole", "domperidone", "Pantoprazole", "Domperidone"),
)

# Curated clinic shelf. Fuzzy and phonetic scoring use only this list.
# The full indian_drugs.db stays available for exact lookup and the search box.
OPD_BRANDS: list[dict] = [
    {"name": "Combiflam", "generic": "Ibuprofen + Paracetamol", "strength": None, "aliases": ["combiflam", "combi flam"]},
    {"name": "Dolo", "generic": "Paracetamol", "strength": "650mg", "aliases": ["dolo", "dolo 650"]},
    {"name": "Calpol", "generic": "Paracetamol", "strength": "500mg", "aliases": ["calpol"]},
    {"name": "Crocin", "generic": "Paracetamol", "strength": "500mg", "aliases": ["crocin"]},
    {"name": "Pan-D", "generic": "Pantoprazole + Domperidone", "strength": "40mg", "aliases": ["pan-d", "pan d", "pand"]},
    {"name": "Pan 40", "generic": "Pantoprazole", "strength": "40mg", "aliases": ["pan", "pan 40", "pan40"]},
    {"name": "Omez", "generic": "Omeprazole", "strength": "20mg", "aliases": ["omez"]},
    {"name": "Augmentin", "generic": "Amoxicillin + Clavulanic Acid", "strength": "625mg", "aliases": ["augmentin"]},
    {"name": "Mox", "generic": "Amoxicillin", "strength": "500mg", "aliases": ["mox"]},
    {"name": "Azithral", "generic": "Azithromycin", "strength": "500mg", "aliases": ["azithral"]},
    {"name": "Shelcal", "generic": "Calcium + Vitamin D3", "strength": "500mg", "aliases": ["shelcal"]},
    {"name": "Telma", "generic": "Telmisartan", "strength": "40mg", "aliases": ["telma"]},
    {"name": "Glycomet", "generic": "Metformin", "strength": "500mg", "aliases": ["glycomet"]},
    {"name": "Montair LC", "generic": "Montelukast + Levocetirizine", "strength": None, "aliases": ["montair lc", "montair-lc", "montair"]},
    {"name": "Allegra", "generic": "Fexofenadine", "strength": "120mg", "aliases": ["allegra"]},
    {"name": "Sinarest", "generic": "Paracetamol + Phenylephrine + Chlorpheniramine", "strength": None, "aliases": ["sinarest"]},
    {"name": "Meftal Spas", "generic": "Mefenamic Acid + Dicyclomine", "strength": None, "aliases": ["meftal spas", "meftal-spas", "meftal"]},
    {"name": "Zerodol", "generic": "Aceclofenac", "strength": "100mg", "aliases": ["zerodol"]},
    {"name": "Ecosprin", "generic": "Aspirin", "strength": "75mg", "aliases": ["ecosprin"]},
    {"name": "Atorva", "generic": "Atorvastatin", "strength": "10mg", "aliases": ["atorva"]},
    {"name": "Thyronorm", "generic": "Levothyroxine", "strength": None, "aliases": ["thyronorm"]},
    {"name": "Rantac", "generic": "Ranitidine", "strength": "150mg", "aliases": ["rantac"]},
    {"name": "Electral", "generic": "Oral Rehydration Salts", "strength": None, "aliases": ["electral"]},
    {"name": "Flexon", "generic": "Ibuprofen + Paracetamol", "strength": None, "aliases": ["flexon"]},
    {"name": "Cyclopam", "generic": "Dicyclomine + Paracetamol", "strength": None, "aliases": ["cyclopam"]},
    {"name": "Nexito", "generic": "Escitalopram", "strength": "10mg", "aliases": ["nexito"]},
    {"name": "Clonotril", "generic": "Clonazepam", "strength": "0.5mg", "aliases": ["clonotril"]},
    {"name": "Azee", "generic": "Azithromycin", "strength": "500mg", "aliases": ["azee"]},
    {"name": "Clavam", "generic": "Amoxicillin + Clavulanic Acid", "strength": "625mg", "aliases": ["clavam"]},
    {"name": "Pantocid", "generic": "Pantoprazole", "strength": "40mg", "aliases": ["pantocid"]},
    {"name": "Cetzine", "generic": "Cetirizine", "strength": "10mg", "aliases": ["cetzine"]},
    {"name": "Montek LC", "generic": "Montelukast + Levocetirizine", "strength": None, "aliases": ["montek lc", "montek"]},
    {"name": "Gemcal", "generic": "Calcium + Vitamin D3", "strength": "500mg", "aliases": ["gemcal"]},
    {"name": "Taxim-O", "generic": "Cefixime", "strength": "200mg", "aliases": ["taxim-o", "taxim o", "taxim"]},
    {"name": "Cifran", "generic": "Ciprofloxacin", "strength": "500mg", "aliases": ["cifran"]},
    {"name": "Metrogyl", "generic": "Metronidazole", "strength": "400mg", "aliases": ["metrogyl"]},
    {"name": "Doxy-1", "generic": "Doxycycline", "strength": "100mg", "aliases": ["doxy-1", "doxy 1", "doxy"]},
    {"name": "Stamlo", "generic": "Amlodipine", "strength": "5mg", "aliases": ["stamlo"]},
    {"name": "Rosuvas", "generic": "Rosuvastatin", "strength": "10mg", "aliases": ["rosuvas"]},
]

OPD_EXTRA_GENERICS: list[dict] = [
    {"name": "Vitamin D3", "generic": "Vitamin D3", "strength": "60000IU", "aliases": ["vitamin d3", "cholecalciferol"]},
    {"name": "Oral Rehydration Salts", "generic": "Oral Rehydration Salts", "strength": None, "aliases": ["oral rehydration salts"]},
]


def _compact(value: str) -> str:
    return re.sub(r"[^a-z0-9]", "", (value or "").lower())


def brand_base(name: str) -> str:
    text = name.lower()
    text = re.sub(r"\([^)]*\)", " ", text)
    text = _PACK.sub(" ", text)
    text = _DOSE.sub(" ", text)
    text = _FORM.sub(" ", text)
    text = _RELEASE.sub(" ", text)
    text = re.sub(r"[^a-z0-9+\- ]", " ", text)
    text = re.sub(r"\s+", " ", text).strip(" -")
    return text


def composition_salts(composition: str) -> list[str]:
    salts = []
    for match in _SALT_PART.finditer(composition or ""):
        salt = re.sub(r"\s+", " ", match.group(1)).strip(" -")
        if salt:
            salts.append(salt)
    lowered = {salt.lower() for salt in salts}
    for left, right, left_name, right_name in _PREFERRED_PAIRS:
        if left in lowered and right in lowered:
            return [left_name, right_name]
    return salts


def composition_label(composition: str) -> str:
    salts = composition_salts(composition)
    if salts == ["Pantoprazole", "Domperidone"]:
        parts = [part.strip() for part in re.split(r"\s+\+\s+", composition) if part.strip()]
        ordered = []
        for wanted in ("pantoprazole", "domperidone"):
            for part in parts:
                if part.lower().startswith(wanted):
                    ordered.append(part)
        if len(ordered) == 2:
            return " + ".join(ordered)
    return composition


@lru_cache(maxsize=1)
def load_drugs() -> list[dict]:
    drugs = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    if len(drugs) < 120:
        raise RuntimeError(f"Drug dictionary has {len(drugs)} entries; expected at least 120")
    return drugs


def _ensure_catalog_db(path: Path) -> Path:
    if path.exists():
        return path
    gz_path = Path(f"{path}.gz") if path != DB_PATH else DB_GZ_PATH
    if not gz_path.exists():
        return path
    tmp = path.with_suffix(".db.tmp")
    with gzip.open(gz_path, "rb") as src, tmp.open("wb") as dst:
        shutil.copyfileobj(src, dst)
    tmp.replace(path)
    return path


class IndianCatalog:
    def __init__(self, path: Path = DB_PATH) -> None:
        path = _ensure_catalog_db(path)
        self.available = path.exists()
        self.generic_display: dict[str, str] = {}
        self.generic_names: list[str] = []
        self.conn: sqlite3.Connection | None = None
        if not self.available:
            return
        self.conn = sqlite3.connect(f"file:{path}?mode=ro", uri=True, check_same_thread=False)
        for salt, display in self.conn.execute("SELECT salt, display FROM generics"):
            self.generic_display[salt] = display
        self.generic_names = list(self.generic_display)

    def has_generic(self, name: str) -> bool:
        key = name.lower().strip()
        base = brand_base(name)
        options = {key, base, _SALT_SPELLINGS.get(key, ""), _SALT_SPELLINGS.get(base, "")}
        return any(option and option in self.generic_display for option in options)

    def brand(self, surface: str) -> tuple[str, str] | None:
        if self.conn is None:
            return None
        key = brand_base(surface)
        if not key or key in STOPWORDS:
            return None
        row = self.conn.execute(
            """
            SELECT brands.brand_base, compositions.composition
            FROM brands
            JOIN compositions ON compositions.id = brands.composition_id
            WHERE brands.brand_base = ?
            """,
            (key,),
        ).fetchone()
        if row is None:
            return None
        return row[0], composition_label(row[1])

    def exact_generic(self, phrase: str) -> str | None:
        key = phrase.lower().strip()
        return self.generic_display.get(key)

    def fuzzy(self, token: str) -> tuple[str, str, float] | None:
        """Return (kind, label, confidence) for a generic or a prefix-scoped brand."""
        if self.conn is None or len(token) < 5 or token.lower() in STOPWORDS:
            return None
        generic = process.extractOne(
            token.lower(),
            self.generic_names,
            scorer=fuzz.ratio,
            score_cutoff=86,
        )
        best_kind = ""
        best_label = ""
        best_score = 0
        if generic is not None:
            best_kind = "generic"
            best_label = self.generic_display[generic[0]]
            best_score = int(generic[1])
        prefix = token.lower()[:3]
        rows = self.conn.execute(
            """
            SELECT brands.brand_base, compositions.composition
            FROM brands
            JOIN compositions ON compositions.id = brands.composition_id
            WHERE brands.brand_base LIKE ?
            LIMIT 200
            """,
            (prefix + "%",),
        ).fetchall()
        if rows:
            choice = process.extractOne(
                token.lower(),
                [row[0] for row in rows],
                scorer=fuzz.ratio,
                score_cutoff=86,
            )
            if choice is not None and int(choice[1]) > best_score:
                composition = next(row[1] for row in rows if row[0] == choice[0])
                best_kind = "brand"
                best_label = composition_label(composition)
                best_score = int(choice[1])
        if best_score < 86:
            return None
        return best_kind, best_label, round(best_score / 100, 2)


class DrugMatcher:
    def __init__(self) -> None:
        self.drugs = load_drugs()
        self.by_name = {drug["name"].lower(): drug for drug in self.drugs}
        self.aliases: list[tuple[str, dict, str]] = []
        for drug in self.drugs:
            for surface in [drug["name"], *drug.get("aliases", [])]:
                self.aliases.append((surface.lower(), drug, surface))
        self._load_opd()
        for entry in self.opd:
            if entry["kind"] != "brand":
                continue
            for surface in [entry["name"], *entry["aliases"]]:
                self.aliases.append((surface.lower(), entry["drug"], entry["name"]))
        self.aliases.sort(key=lambda item: len(item[0]), reverse=True)
        seen: set[str] = set()
        self.common_forms: list[tuple[str, dict, str]] = []
        for alias, drug, surface in self.aliases:
            key = re.sub(r"[^a-z0-9]", "", alias)
            if len(key) < 3 or key in seen:
                continue
            seen.add(key)
            self.common_forms.append((key, drug, surface))
        self.catalog = IndianCatalog()
        self.formulary: list[dict] = []
        self._formulary_seen: set[tuple[str, str]] = set()
        self._build_formulary()

    def lasa_warning(self, drug: dict) -> str | None:
        others = [name for name in drug.get("lasa") or [] if name]
        if not others:
            return None
        joined = " and ".join(others) if len(others) == 1 else ", ".join(others)
        return (
            f"{drug['name']} looks or sounds like {joined}. "
            "Confirm this is the intended medicine before it reaches the patient."
        )

    def lasa_for_salts(self, salts: list[str]) -> list[str]:
        found: list[str] = []
        for salt in salts:
            curated = self.by_name.get(salt.lower())
            if not curated:
                continue
            for other in curated.get("lasa") or []:
                if other not in found:
                    found.append(other)
        return found

    def find_in_text(self, text: str) -> list[dict]:
        lower = text.lower()
        occupied = [False] * (len(lower) + 1)
        hits: list[dict] = []

        for alias, drug, surface in self.aliases:
            start = 0
            while True:
                index = lower.find(alias, start)
                if index < 0:
                    break
                end = index + len(alias)
                start = index + 1
                if not _boundary(lower, index, end) or any(occupied[index:end]):
                    continue
                for pos in range(index, end):
                    occupied[pos] = True
                hits.append(self._curated_hit(index, end, drug, surface))

        tokens = [
            match
            for match in re.finditer(r"[A-Za-z][A-Za-z0-9\-]{1,}", text)
            if not any(occupied[match.start() : match.end()])
        ]
        self._buffer = []
        self._match_bigrams(tokens, occupied)
        index = 0
        while index < len(tokens):
            if any(occupied[tokens[index].start() : tokens[index].end()]):
                index += 1
                continue
            index += self._catalog_hit(text, tokens, index, occupied)
        self._match_opd_phonetic(text, occupied)
        self._recover_unknown(text, occupied)
        hits.extend(self._buffer)
        self._buffer = []
        hits = self._anchor_strengths(text, hits)
        hits.sort(key=lambda hit: hit["start"])
        return hits

    def _curated_hit(self, start: int, end: int, drug: dict, surface: str) -> dict:
        brand_entry = self._opd_alias.get(_compact(surface))
        if brand_entry is not None:
            resolved = brand_entry["drug"]
            return {
                "start": start,
                "end": end,
                "drug": resolved,
                "matched": surface,
                "confidence": 0.99,
                "generic_composition": brand_entry["generic"],
                "verified_in_indian_db": True,
            }
        brand = self.catalog.brand(surface)
        salts = composition_salts(brand[1]) if brand else [drug["name"]]
        verified = bool(brand) or self.catalog.has_generic(drug["name"]) or any(
            self.catalog.has_generic(part) for part in drug["name"].split()
        )
        resolved = drug
        composition = brand[1] if brand else None
        if brand and len(salts) >= 2:
            resolved = {
                "name": " + ".join(salts),
                "default_strength": drug.get("default_strength"),
                "form": drug.get("form"),
                "lasa": self.lasa_for_salts(salts),
            }
            verified = True
        elif composition is None and verified:
            composition = drug["name"]
        return {
            "start": start,
            "end": end,
            "drug": resolved,
            "matched": surface,
            "confidence": 0.99,
            "generic_composition": composition,
            "verified_in_indian_db": verified if self.catalog.available else False,
        }

    def _match_bigrams(self, tokens: list[re.Match[str]], occupied: list[bool]) -> None:
        """Join split Whisper tokens such as 'Cetary Rizin' or 'Pan D'."""
        index = 0
        while index < len(tokens) - 1:
            first, second = tokens[index], tokens[index + 1]
            if any(occupied[first.start() : first.end()]) or any(occupied[second.start() : second.end()]):
                index += 1
                continue
            left, right = first.group(0), second.group(0)
            left_stop = left.lower() in STOPWORDS
            right_stop = right.lower() in STOPWORDS
            if left_stop or right_stop:
                index += 1
                continue
            single_letter = len(left) >= 3 and len(right) == 1
            if not single_letter and (len(left) < 4 or len(right) < 4):
                index += 1
                continue
            joined = _phonetic_key(left + right)
            best_score = 0
            best_drug = None
            best_surface = ""
            for key, drug, surface in self.common_forms:
                score = fuzz.ratio(joined, _phonetic_key(key))
                if score > best_score:
                    best_score = score
                    best_drug = drug
                    best_surface = surface
            if best_drug is None or best_score < 84:
                index += 1
                continue
            for pos in range(first.start(), second.end()):
                occupied[pos] = True
            hit = self._curated_hit(first.start(), second.end(), best_drug, best_surface)
            hit["confidence"] = 0.99 if best_score >= 90 else 0.9
            hit["matched"] = f"{left} {right}"
            self._buffer.append(hit)
            index += 2

    def _recover_unknown(self, text: str, occupied: list[bool]) -> None:
        """Keep '<unknown> <strength>' instead of dropping it, and suggest a neighbor."""
        for match in re.finditer(
            r"\b([A-Za-z][A-Za-z\-]{2,})\s+(\d+(?:\.\d+)?)"
            r"(?!\s*(?:tablets?|tabs?|days?|din|dina|weeks?|months?|times|hours?|hrs?)\b)",
            text,
            re.I,
        ):
            start, end = match.start(1), match.end(1)
            if any(occupied[start:end]):
                continue
            word = match.group(1)
            if word.lower() in STOPWORDS or len(word) < 3:
                continue
            brand = self.catalog.brand(word)
            if self.by_name.get(word.lower()) or self.catalog.has_generic(word):
                continue
            strength = match.group(2)
            if brand and _composition_has_strength(brand[1], strength):
                continue
            suggestion, composition = self._suggest(word, strength)
            for pos in range(start, end):
                occupied[pos] = True
            self._buffer.append(
                {
                    "start": start,
                    "end": end,
                    "drug": {
                        "name": word,
                        "default_strength": f"{strength}mg",
                        "form": "Tablet",
                        "lasa": [],
                    },
                    "matched": word,
                    "confidence": 0.5,
                    "generic_composition": None,
                    "verified_in_indian_db": False,
                    "suggested_match": suggestion,
                    "suggested_composition": composition,
                }
            )

    def _suggest(self, word: str, strength: str) -> tuple[str | None, str | None]:
        from rapidfuzz.distance import Levenshtein

        target = re.sub(r"[^a-z0-9]", "", word.lower())
        best_rank: tuple[int, int, int] | None = None
        best_label = ""
        best_composition = ""
        for key, drug, surface in self.common_forms:
            if not 3 <= len(key) <= 14:
                continue
            default = str(drug.get("default_strength") or "")
            digits = re.match(r"(\d+(?:\.\d+)?)", default)
            signature = digits.group(1) if digits else ""
            distance = Levenshtein.distance(target, key)
            score = fuzz.ratio(target, key)
            if distance > 2 and score < 70:
                continue
            strength_matches = signature == strength
            rank = (0 if strength_matches else 1, distance, -score)
            if best_rank is None or rank < best_rank:
                best_rank = rank
                if surface.lower().endswith(strength):
                    label = surface
                elif strength_matches:
                    label = f"{surface} {strength}"
                else:
                    label = surface
                best_label = re.sub(r"\s+", " ", label).strip()
                best_composition = f"{drug['name']} ({strength}mg)"
        if best_rank is None:
            return None, None
        return best_label, best_composition

    def _catalog_hit(self, text: str, tokens: list[re.Match[str]], index: int, occupied: list[bool]) -> int:
        for size in (3, 2, 1):
            if index + size > len(tokens):
                continue
            chunk = tokens[index : index + size]
            if any(token.group(0).lower() in STOPWORDS for token in chunk):
                if size == 1:
                    break
                continue
            phrase = " ".join(token.group(0) for token in chunk)
            brand = self.catalog.brand(phrase) if size >= 1 else None
            generic = self.catalog.exact_generic(phrase.lower()) if brand is None else None
            if brand is None and generic is None:
                continue
            spoken = _following_strength(text, chunk[-1].end())
            suggestion = self._suggest(phrase, spoken)[0] if spoken else None
            if (
                brand
                and spoken
                and suggestion
                and suggestion.endswith(spoken)
                and not _composition_has_strength(brand[1], spoken)
            ):
                # "Robo 650" is a real short brand at the wrong strength. Leave it
                # unverified so the doctor can accept the Dolo 650 neighbor.
                return size
            self._occupy(chunk, occupied)
            if brand:
                known = self._opd_alias.get(_compact(phrase))
                if known is not None:
                    name = known["name"]
                    composition = known["generic"]
                    drug = known["drug"]
                else:
                    # Keep the spoken brand. The salt lives on generic_composition.
                    name = " ".join(part.capitalize() for part in brand_base(phrase).split()) or phrase
                    composition = brand[1]
                    drug = self._drug_for_name(name, composition_salts(composition))
            else:
                name = generic or phrase
                drug = self._drug_for_name(name, [name])
                composition = name
            return self._store_catalog_hit(
                chunk[0].start(), chunk[-1].end(), drug, phrase, composition, 0.99, size
            )
        return 1

    def _store_catalog_hit(
        self,
        start: int,
        end: int,
        drug: dict,
        matched: str,
        composition: str | None,
        confidence: float,
        size: int,
    ) -> int:
        hit = {
            "start": start,
            "end": end,
            "drug": drug,
            "matched": matched,
            "confidence": confidence,
            "generic_composition": composition,
            "verified_in_indian_db": True,
        }
        pending = getattr(self, "_buffer", None)
        if pending is None:
            self._buffer = [hit]
        else:
            pending.append(hit)
        return size

    def _drug_for_name(self, name: str, salts: list[str]) -> dict:
        curated = self.by_name.get(name.lower())
        if curated and len(salts) < 2:
            return curated
        return {
            "name": name,
            "default_strength": curated.get("default_strength") if curated else None,
            "form": curated.get("form") if curated else "Tablet",
            "lasa": self.lasa_for_salts(salts),
        }

    def _occupy(self, chunk: list[re.Match[str]], occupied: list[bool]) -> None:
        for token in chunk:
            for pos in range(token.start(), token.end()):
                occupied[pos] = True

    def _load_opd(self) -> None:
        """Clinic generics from the curated list, plus the retail brands doctors actually say."""
        self.opd: list[dict] = []
        self._opd_alias: dict[str, dict] = {}
        seen: set[str] = set()
        for brand in OPD_BRANDS:
            parent_name = brand["generic"].split("+")[0].strip()
            parent = self.by_name.get(parent_name.lower()) or self.by_name.get(brand["generic"].lower())
            strength = brand.get("strength")
            if not strength and parent and "+" not in brand["generic"]:
                strength = parent.get("default_strength")
            drug = {
                "name": brand["name"],
                "default_strength": strength,
                "form": (parent or {}).get("form") or "Tablet",
                "lasa": list((parent or {}).get("lasa") or []),
            }
            entry = {**brand, "strength": strength, "kind": "brand", "drug": drug}
            self.opd.append(entry)
            seen.add(brand["name"].lower())
            for surface in [brand["name"], *brand["aliases"]]:
                self._opd_alias[_compact(surface)] = entry
        for drug in self.drugs:
            if drug["name"].lower() in seen:
                continue
            entry = {
                "name": drug["name"],
                "generic": drug["name"],
                "strength": drug.get("default_strength"),
                "aliases": [],
                "kind": "generic",
                "drug": drug,
            }
            self.opd.append(entry)
            seen.add(drug["name"].lower())
        for extra in OPD_EXTRA_GENERICS:
            if extra["name"].lower() in seen:
                continue
            drug = {
                "name": extra["name"],
                "default_strength": extra.get("strength"),
                "form": "Tablet",
                "lasa": [],
            }
            self.opd.append({**extra, "kind": "generic", "drug": drug})
            seen.add(extra["name"].lower())

    def _build_formulary(self) -> None:
        brand_keys = set(self._opd_alias)
        for entry in self.opd:
            surfaces = [entry["name"], *entry.get("aliases", [])]
            if entry["kind"] != "brand":
                for alias in entry["drug"].get("aliases") or []:
                    if _compact(alias) in brand_keys:
                        continue
                    surfaces.append(alias)
            for surface in surfaces:
                self._remember(
                    surface,
                    entry["name"],
                    entry.get("strength") or entry["drug"].get("default_strength"),
                    entry["generic"],
                    entry["drug"],
                )

    def _remember(
        self,
        surface: str,
        canonical: str,
        strength: str | None,
        composition: str | None,
        drug: dict,
    ) -> None:
        surface = (surface or "").strip()
        if not re.fullmatch(r"[A-Za-z][A-Za-z0-9 +\-/]{1,}", surface):
            return
        compact = re.sub(r"[^a-z0-9]", "", surface.lower())
        if len(compact) < 3:
            return
        key = (compact, canonical.lower())
        if key in self._formulary_seen:
            return
        self._formulary_seen.add(key)
        self.formulary.append(
            {
                "surface": surface,
                "compact": compact,
                "phonetic": phonetic_key(surface),
                "canonical": canonical,
                "signature": _strength_signature(strength),
                "composition": composition,
                "drug": drug,
            }
        )

    def _match_opd_phonetic(self, text: str, occupied: list[bool]) -> None:
        """Score leftover words against the OPD shelf only, even when no strength was spoken."""
        words = [
            match
            for match in _WORD.finditer(text)
            if not any(occupied[match.start() : match.end()])
            and match.group(0).lower() not in STOPWORDS
            and not re.match(r"\s+(?:ji|devi|avare)\b", text[match.end() : match.end() + 12], re.I)
        ]
        index = 0
        while index < len(words):
            best: tuple[float, list[re.Match[str]], list[tuple[float, dict]]] | None = None
            for size in (1, 2, 3):
                if index + size > len(words):
                    continue
                chunk = words[index : index + size]
                if any(re.search(r"[.?!]|\d", text[chunk[pos].end() : chunk[pos + 1].start()]) for pos in range(size - 1)):
                    continue
                phrase = " ".join(token.group(0) for token in chunk)
                if len(_compact(phrase)) < 5:
                    continue
                ranked = self._rank_window(phrase, "", adjust_strength=False)
                if not ranked:
                    continue
                score = ranked[0][0]
                if best is None or score > best[0]:
                    best = (score, chunk, ranked)
            if best is None:
                index += 1
                continue
            score, chunk, ranked = best
            winner = ranked[0][1]
            key = phonetic_key(" ".join(token.group(0) for token in chunk))
            phonetic = 0.0
            if key and winner["phonetic"] and len(key) >= 4 and len(winner["phonetic"]) >= 4:
                phonetic = float(fuzz.ratio(key, winner["phonetic"]))
            close_phonetic = (
                phonetic >= 82
                and abs(len(key) - len(winner["phonetic"])) <= 1
                and min(len(key), len(winner["phonetic"])) >= 5
            )
            if score < 85 and not close_phonetic:
                index += 1
                continue
            start, end = chunk[0].start(), chunk[-1].end()
            for pos in range(start, end):
                occupied[pos] = True
            drug = winner["drug"]
            self._buffer.append(
                {
                    "start": start,
                    "end": end,
                    "drug": drug,
                    "matched": " ".join(token.group(0) for token in chunk),
                    "confidence": 0.93,
                    "generic_composition": winner.get("composition") or drug.get("name"),
                    "verified_in_indian_db": True,
                    "suggestions": [],
                }
            )
            index += len(chunk)

    def _rank_window(self, window: str, spoken: str, adjust_strength: bool = True) -> list[tuple[float, dict]]:
        compact = re.sub(r"[^a-z0-9]", "", window.lower())
        key = phonetic_key(window)
        best: dict[str, tuple[float, dict]] = {}
        for entry in self.formulary:
            raw = fuzz.ratio(compact, entry["compact"])
            phonetic = 0
            if key and entry["phonetic"] and len(key) >= 4 and len(entry["phonetic"]) >= 4:
                phonetic = fuzz.ratio(key, entry["phonetic"])
            score = float(max(raw, phonetic))
            signature = entry["signature"]
            if adjust_strength and spoken:
                if signature and signature == spoken:
                    score += 8
                elif signature and signature != spoken:
                    score -= 25
            current = best.get(entry["canonical"].lower())
            if current is None or score > current[0]:
                best[entry["canonical"].lower()] = (score, entry)
        ranked = sorted(best.values(), key=lambda item: item[0], reverse=True)
        return ranked

    def _anchor_strengths(self, text: str, hits: list[dict]) -> list[dict]:
        """Bind each spoken strength to the 1–3 words in front of it."""
        kept = list(hits)
        for match in _STRENGTH_ANCHOR.finditer(text):
            spoken = match.group(1)
            words = _content_words_before(text, match.start())
            if not words:
                continue
            ranked_by_window: list[tuple[float, list[re.Match[str]], list[tuple[float, dict]]]] = []
            for size in (1, 2, 3):
                if size > len(words):
                    continue
                window_words = words[-size:]
                phrase = " ".join(token.group(0) for token in window_words)
                ranked = self._rank_window(phrase, spoken)
                if not ranked:
                    continue
                ranked_by_window.append((ranked[0][0], window_words, ranked))
            if not ranked_by_window:
                continue
            score, window_words, ranked = max(ranked_by_window, key=lambda item: item[0])
            if score < 65:
                continue
            start, end = words[0].start(), words[-1].end()
            overlapping = [hit for hit in kept if hit["start"] < end and hit["end"] > start]
            # Keep a verified drug whose usual strength agrees with what was spoken.
            # Placeholder recoveries and strength conflicts yield to this score.
            if overlapping and all(
                hit.get("verified_in_indian_db") and not _hit_strength_conflicts(hit, spoken)
                for hit in overlapping
            ):
                continue
            verified = score >= 85
            winner = ranked[0][1]
            suggestions = [item[1]["canonical"] for item in ranked[:3]]
            if verified:
                drug = winner["drug"]
                kept = [hit for hit in kept if hit not in overlapping]
                kept.append(
                    {
                        "start": start,
                        "end": end,
                        "drug": drug,
                        "matched": " ".join(token.group(0) for token in window_words),
                        "confidence": 0.93,
                        "generic_composition": winner.get("composition") or drug.get("name"),
                        "verified_in_indian_db": True,
                        "suggestions": [],
                    }
                )
                continue
            spoken_name = " ".join(token.group(0) for token in window_words)
            kept = [hit for hit in kept if hit not in overlapping]
            kept.append(
                {
                    "start": start,
                    "end": end,
                    "drug": {
                        "name": spoken_name,
                        "default_strength": f"{spoken}mg",
                        "form": "Tablet",
                        "lasa": [],
                    },
                    "matched": spoken_name,
                    "confidence": round(min(score, 84) / 100, 2),
                    "generic_composition": None,
                    "verified_in_indian_db": False,
                    "suggested_match": suggestions[0] if suggestions else None,
                    "suggestions": suggestions,
                }
            )
        return kept

    def search(self, query: str, limit: int = 8) -> list[dict]:
        cleaned = (query or "").strip()
        if len(cleaned) < 2 or self.catalog.conn is None:
            return []
        limit = max(1, min(int(limit or 8), 20))
        found: list[dict] = []
        seen: set[str] = set()

        def add(name: str, composition: str | None, strength: str | None) -> None:
            label = re.sub(r"\s+", " ", name).strip()
            if not label or label.lower() in seen:
                return
            seen.add(label.lower())
            found.append(
                {
                    "name": label,
                    "generic_composition": composition or label,
                    "default_strength": strength,
                }
            )

        needle = cleaned.lower()
        prefix = needle + "%"
        contains = "%" + needle + "%"
        for pattern in (prefix, contains):
            if len(found) >= limit:
                break
            rows = self.catalog.conn.execute(
                """
                SELECT generics.display
                FROM generics
                WHERE generics.salt LIKE ?
                ORDER BY length(generics.salt)
                LIMIT ?
                """,
                (pattern, limit),
            ).fetchall()
            for (display,) in rows:
                curated = self.by_name.get(display.lower())
                add(display, display, curated.get("default_strength") if curated else None)
            brand_rows = self.catalog.conn.execute(
                """
                SELECT brands.brand_base, compositions.composition
                FROM brands
                JOIN compositions ON compositions.id = brands.composition_id
                WHERE brands.brand_base LIKE ?
                ORDER BY length(brands.brand_base)
                LIMIT ?
                """,
                (pattern, limit),
            ).fetchall()
            for base, composition in brand_rows:
                label = " ".join(part.capitalize() for part in base.split())
                add(label, composition_label(composition), _strength_from_text(composition))
        if len(found) < limit:
            key = phonetic_key(cleaned)
            phonetic_hits = []
            for entry in self.formulary:
                score = fuzz.ratio(key, entry["phonetic"]) if key and entry["phonetic"] else 0
                if score >= 70:
                    phonetic_hits.append((score, entry))
            phonetic_hits.sort(key=lambda item: item[0], reverse=True)
            for _score, entry in phonetic_hits:
                if len(found) >= limit:
                    break
                add(entry["canonical"], entry.get("composition"), entry["drug"].get("default_strength"))
        return found[:limit]


_STRENGTH_ANCHOR = re.compile(
    r"(?<![\d.])(\d+(?:\.\d+)?)"
    r"(?!\s*(?:mg|mcg|g|ml|iu|%)?\s*(?:tablets?|tabs?|days?|din|dina|weeks?|months?|times|hours?|hrs?)\b)",
    re.I,
)
_WORD = re.compile(r"[A-Za-z][A-Za-z0-9\-]{1,}")


def _content_words_before(text: str, anchor: int) -> list[re.Match[str]]:
    words = [match for match in _WORD.finditer(text) if match.end() <= anchor]
    chosen: list[re.Match[str]] = []
    previous = anchor
    for match in reversed(words):
        gap = text[match.end() : previous]
        if re.search(r"[.?!]|\d", gap):
            break
        previous = match.start()
        if match.group(0).lower() in STOPWORDS:
            continue
        chosen.append(match)
        if len(chosen) == 3:
            break
    chosen.reverse()
    return chosen


def _hit_strength_matches(hit: dict, spoken: str) -> bool:
    return _strength_signature(hit.get("drug", {}).get("default_strength")) == spoken


def _hit_strength_conflicts(hit: dict, spoken: str) -> bool:
    signature = _strength_signature(hit.get("drug", {}).get("default_strength"))
    return bool(signature) and signature != spoken


def _strength_from_text(value: str | None) -> str | None:
    match = re.search(r"(\d+(?:\.\d+)?)\s*(mg|mcg|g|ml|iu|%)", value or "", re.I)
    if not match:
        return None
    return f"{match.group(1)}{match.group(2).lower()}"


def _following_strength(text: str, end: int) -> str | None:
    match = re.match(r"\s+(\d+(?:\.\d+)?)\b", text[end:])
    return match.group(1) if match else None


def _composition_has_strength(composition: str, strength: str) -> bool:
    return re.search(rf"(?<!\d){re.escape(strength)}(?!\d)", composition or "") is not None


def phonetic_key(text: str) -> str:
    """Strength-anchored key: fold the letters Whisper confuses, then drop vowels."""
    cleaned = re.sub(r"[^a-z0-9]", "", (text or "").lower())
    cleaned = cleaned.replace("ph", "f").replace("x", "ks")
    cleaned = re.sub(r"[cq]", "k", cleaned)
    cleaned = cleaned.replace("z", "s").replace("w", "v")
    cleaned = re.sub(r"(.)\1+", r"\1", cleaned)
    return re.sub(r"[aeiouy]", "", cleaned)


def _phonetic_key(value: str) -> str:
    """Fold the vowel Whisper most often swaps in split Hinglish drug names."""
    return re.sub(r"[^a-z0-9]", "", value.lower()).replace("y", "i")


def _strength_signature(value: str | None) -> str:
    if not value:
        return ""
    match = re.match(r"(\d+(?:\.\d+)?)", str(value))
    return match.group(1) if match else ""


def _boundary(text: str, start: int, end: int) -> bool:
    before_ok = start == 0 or not text[start - 1].isalnum()
    after_ok = end == len(text) or not text[end].isalnum()
    return before_ok and after_ok


matcher = DrugMatcher()
