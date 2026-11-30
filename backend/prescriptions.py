"""Local prescription store. Approved cards survive a refresh and a phone scan."""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "data" / "prescriptions.db"


def _connect() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS prescriptions (
            rx_id TEXT PRIMARY KEY,
            payload TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )
    return conn


def save_prescription(rx_id: str, payload: dict) -> None:
    conn = _connect()
    try:
        conn.execute(
            "INSERT OR REPLACE INTO prescriptions (rx_id, payload, created_at) VALUES (?, ?, ?)",
            (rx_id, json.dumps(payload), datetime.now(timezone.utc).isoformat()),
        )
        conn.commit()
    finally:
        conn.close()


def load_prescription(rx_id: str) -> dict | None:
    conn = _connect()
    try:
        row = conn.execute(
            "SELECT payload FROM prescriptions WHERE rx_id = ?",
            (rx_id,),
        ).fetchone()
    finally:
        conn.close()
    if row is None:
        return None
    return json.loads(row[0])
