"""Build a compact offline Indian drug catalog.

Reads the junioralive Indian Medicine Dataset CSV (downloaded once, or an
existing local file) and writes backend/data/indian_drugs.db. Docker uses the
committed database and does not download the CSV at startup.

    python backend/scripts/build_drug_db.py
"""

from __future__ import annotations

import csv
import re
import sqlite3
import sys
import urllib.request
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
CSV_PATH = DATA / "indian_medicine_data.csv"
DB_PATH = DATA / "indian_drugs.db"
CSV_URL = "https://raw.githubusercontent.com/junioralive/Indian-Medicine-Dataset/main/DATA/indian_medicine_data.csv"

sys.path.insert(0, str(ROOT))
from drug_matcher import STOPWORDS, brand_base, matcher  # noqa: E402

ALLOW_SHORT = {"ors", "pcm", "pan-d"}
_SALT = re.compile(r"([^+(]+?)\s*(?:\([^)]*\))?\s*(?:\+|$)")


def ensure_csv(path: Path) -> None:
    if path.exists() and path.stat().st_size > 1000:
        print(f"Using local CSV {path}")
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    print(f"Downloading {CSV_URL}")
    urllib.request.urlretrieve(CSV_URL, path)


def keep_brand(base: str) -> bool:
    if not base or base in STOPWORDS:
        return False
    compact = re.sub(r"[^a-z0-9]", "", base)
    if len(compact) <= 3 and base not in ALLOW_SHORT:
        return False
    if compact.isdigit():
        return False
    return True


def composition_of(row: dict) -> str:
    parts = []
    for key in ("short_composition1", "short_composition2"):
        value = (row.get(key) or "").strip()
        if value:
            parts.append(re.sub(r"\s+", " ", value))
    return " + ".join(parts)


def salt_names(composition: str) -> list[str]:
    names = []
    for match in _SALT.finditer(composition):
        salt = re.sub(r"\s+", " ", match.group(1)).strip(" -")
        if salt and salt.lower() not in STOPWORDS and len(salt) >= 3:
            names.append(salt)
    return names


def build(csv_path: Path = CSV_PATH, db_path: Path = DB_PATH) -> None:
    ensure_csv(csv_path)
    active: dict[str, Counter] = defaultdict(Counter)
    discontinued: dict[str, Counter] = defaultdict(Counter)
    generic_display: dict[str, str] = {}

    with csv_path.open(encoding="utf-8", errors="replace", newline="") as handle:
        for row in csv.DictReader(handle):
            base = brand_base(row.get("name") or "")
            comp = composition_of(row)
            if not comp:
                continue
            for salt in salt_names(comp):
                generic_display.setdefault(salt.lower(), salt)
            if not keep_brand(base):
                continue
            flag = (row.get("Is_discontinued") or "").strip().upper() == "TRUE"
            (discontinued if flag else active)[base][comp] += 1

    chosen: list[tuple[str, str, int]] = []
    for base in set(active) | set(discontinued):
        if len(base) > 32 or len(base.split()) > 3:
            continue
        pool = active[base] or discontinued[base]
        comp, _count = pool.most_common(1)[0]
        chosen.append((base, comp, 0 if active[base] else 1))

    if matcher.catalog.conn is not None:
        matcher.catalog.conn.close()
        matcher.catalog.conn = None
    if db_path.exists():
        db_path.unlink()
    conn = sqlite3.connect(db_path)
    conn.execute("PRAGMA page_size = 4096")
    conn.execute("CREATE TABLE generics (salt TEXT PRIMARY KEY, display TEXT NOT NULL)")
    conn.execute("CREATE TABLE compositions (id INTEGER PRIMARY KEY, composition TEXT NOT NULL UNIQUE)")
    conn.execute(
        "CREATE TABLE brands (brand_base TEXT PRIMARY KEY, composition_id INTEGER NOT NULL, is_discontinued INTEGER NOT NULL)"
    )
    conn.executemany(
        "INSERT INTO generics (salt, display) VALUES (?, ?)",
        sorted(generic_display.items()),
    )
    composition_ids: dict[str, int] = {}
    for comp in sorted({comp for _base, comp, _flag in chosen}):
        cursor = conn.execute("INSERT INTO compositions (composition) VALUES (?)", (comp,))
        composition_ids[comp] = int(cursor.lastrowid)
    conn.executemany(
        "INSERT INTO brands (brand_base, composition_id, is_discontinued) VALUES (?, ?, ?)",
        [(base, composition_ids[comp], flag) for base, comp, flag in chosen],
    )
    conn.execute("CREATE INDEX idx_brands_base ON brands (brand_base)")
    conn.execute("CREATE INDEX idx_generics_salt ON generics (salt)")
    conn.commit()
    conn.execute("VACUUM")
    conn.close()
    brand_rows = chosen
    size_mb = db_path.stat().st_size / (1024 * 1024)
    print(f"generics={len(generic_display)} brands={len(brand_rows)} size_mb={size_mb:.2f} path={db_path}")
    if size_mb > 15:
        raise SystemExit(f"Database is {size_mb:.1f} MB, above the 15 MB budget")


if __name__ == "__main__":
    build()
