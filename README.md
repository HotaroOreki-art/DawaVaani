# DawaVaani

**Voice-to-verified-prescription and mother-tongue dosing guidance for Indian outpatient clinics.**

DawaVaani listens to a doctor's Hinglish, Kanglish, or English post-consultation summary, structures every medicine into a clinician-verified 4-block prescription, and turns it into a visual dosing card and spoken neural audio guide in **Hindi, Kannada, Marathi, Tamil, or English**. It runs **100% locally with zero API keys** and starts with a single Docker command.

**Live app:** [https://140-245-206-98.sslip.io](https://140-245-206-98.sslip.io)

**Demo:** [Watch on YouTube](https://www.youtube.com/watch?v=pMmSsTIm8m4)

---

## Quick Start (1 Command)

> **Zero API keys. No `.env` file required.** Everything—including `faster-whisper`, the Indian medicine catalog, SQLite persistence, and the React UI—boots locally out of the box.

```bash
git clone https://github.com/HotaroOreki-art/DawaVaani.git
cd DawaVaani
docker compose up --build
```

Open **`http://localhost:3000`** once the containers are up.

- **Stage 01 (Capture):** Record with the local Whisper mic, type/dictate directly into the transcript box (e.g., with Wispr Flow), or click any **One-Click Demo Preset**.
- **Stage 02 (Doctor Review):** Verify doses, resolve flagged safety locks (missing duration, LASA look-alike confirmation, duplicate salt alerts, unverified drug suggestions), then click **Approve & Generate**.
- **Stage 03 (Patient Delivery):** Play or download the neural MP3, print the 80mm/A4 dosing slip, send via 1-tap WhatsApp (`wa.me`), or scan / click **Open Patient Card ↗** to test the standalone `/rx/:id` mobile view.

---

## System Architecture

```mermaid
flowchart LR
    A[Stage 01: Capture<br/>Local faster-whisper Mic<br/>Editable Transcript / Presets] --> B[Deterministic 4-Block Parser<br/>& 3-Tier Indian Formulary Matcher]
    B --> C[Stage 02: Clinician Safety Gate<br/>Missing Duration · LASA Lock<br/>Duplicate Salt · 1-Tap Suggestions]
    C -->|Doctor Approves| D[SQLite Persistence<br/>prescriptions.db + rx_id]
    D --> E[5-Language Template Engine<br/>& edge-tts Neural Audio<br/>en · hi · kn · mr · ta]
    E --> F[Stage 03 & Patient /rx/:id<br/>QR Code · 5-Lang Switcher<br/>0.75x–2.0x Speed · MP3 Download<br/>Print Slip · 1-Tap WhatsApp]
```

---

## Key Features & Safety Design

- **4-Block Clinical Schema:** Separates **Daily Medicines**, **Only When Needed (SOS)** (with symptom triggers and `IRRESPECTIVE_OF_FOOD` defaults), **General Instructions**, and **Red-Flag Return Warnings**—masking warning and lifestyle clauses before drug extraction so words like *"breathing"* or *"sleeping"* never become phantom medicines.
- **3-Tier Indian Drug Matching (Zero Oncology False Positives):**
  1. **Tier 1 (Exact Match):** Curated ~200-item OPD formulary (retail brands + core generics) followed by exact lookup in the offline Indian medicine SQLite catalog (`indian_drugs.db.gz`, auto-decompressed on startup).
  2. **Tier 2 (Strength-Anchored Phonetic & Fuzzy Match — OPD Shelf Only):** Matches noisy ASR outputs (`Kombiflan` → `Combiflam`, `M-oxaline 500` → `Amoxicillin`, `Pantoprasol 40` → `Pantoprazole`) while preserving spoken retail brand names alongside their generic salt composition (`Shelcal` → `Calcium + Vitamin D3`).
  3. **Tier 3 (Full Catalog Autocomplete):** Stage 02 live combobox (`GET /api/drugs/search`) searches the full Indian catalog with 1-tap *"Did you mean?"* suggestion pills for low-confidence hits.
- **Clinician Self-Correction Handling:** Detects inline doctor corrections (*"3 nahi 5 din kardo"*, *"Weight note 3 days make it 5 days"*, *"Paracetamol hata do"*) and logs every applied correction transparently.
- **Deterministic Safety Gates Over Raw ASR:** Unverified speech never reaches the patient. Approval stays locked until missing durations/schedules are filled, LASA pairs (e.g., `Clonazepam` / `Clobazam`) are explicitly confirmed, and duplicate-salt warnings (e.g., `Combiflam` + `Dolo 650` both containing `Paracetamol`) are surfaced clearly.
- **Standalone Multilingual Patient Card (`/rx/:id`):** Persisted in SQLite; patients can switch between **English, हिन्दी, ಕನ್ನಡ, मराठी, and தமிழ்** on demand (`GET /api/prescriptions/{rx_id}?lang=<code>`), adjust playback speed (`0.75x`–`2.0x`), download the neural `.mp3`, print a clean clinic slip (`@media print`), or receive a 1-tap WhatsApp summary.

---

## Folder Structure

```text
DawaVaani/
├── docker-compose.yml            # Single-command startup on http://localhost:3000
├── .env.example                  # Optional placeholders (no .env or keys required)
├── .gitignore
├── README.md
├── backend/
│   ├── Dockerfile                # Python 3.11 + ffmpeg + cached faster-whisper small
│   ├── requirements.txt
│   ├── main.py                   # FastAPI routes (/api/parse, /transcribe, /approve, /prescriptions, /audio)
│   ├── parser.py                 # 4-block Hinglish/Kanglish/English parser & self-corrections
│   ├── drug_matcher.py           # 3-tier OPD formulary + strength-anchored phonetic matcher + search
│   ├── prescriptions.py          # SQLite persistence for approved /rx/:id cards
│   ├── templates.py              # 5-language clinical card & spoken script templates
│   ├── tts.py                    # Async edge-tts Indian neural voices + gTTS fallback
│   ├── stt.py                    # Local faster-whisper transcription with Silero VAD
│   ├── translate.py              # Optional free-text fallback translator (safe offline no-op)
│   ├── schemas.py                # Pydantic request/response contracts
│   ├── test_api.py               # Automated regression & API verification suite
│   ├── scripts/
│   │   └── build_drug_db.py      # Offline SQLite catalog builder
│   └── data/
│       ├── drugs.json            # Curated OPD generics, aliases, and LASA pairs
│       ├── indian_drugs.db.gz    # Compressed Indian medicine catalog (~6 MB, auto-decompressed)
│       └── presets.py            # One-click Hinglish/Kanglish/LASA clinic presets
└── frontend/
    ├── Dockerfile                # Multi-stage Vite build -> nginx:1.27-alpine
    ├── nginx.conf                # Reverse proxy (/api, /audio -> backend:8000) + /rx/* SPA fallback
    ├── vite.config.ts
    └── src/
        ├── app/                  # Router including standalone /rx/:rxId route
        ├── features/
        │   ├── capture/          # Stage 01: Local Whisper mic, transcript editor, demo presets
        │   ├── review/           # Stage 02: Searchable drug combobox, safety gate, LASA & SOS cards
        │   ├── delivery/         # Stage 03: Neural audio player, QR code, WhatsApp, Print slip
        │   └── patient/          # Standalone mobile /rx/:rxId card (5 languages + 0.75x–2.0x player)
        ├── hooks/                # MediaRecorder Whisper capture & client store
        ├── services/             # Typed API client & safety recomputation
        └── styles/print.css      # Dedicated #printable-rx-slip @media print layout
```

---

## Roadmap (Round 3 Finale)

- **Dedicated Sub-1B Clinical GEC SLM:** Fine-tune a compact (<1B parameter) Generative Error Correction model on synthetic and anonymized code-mixed Indian OPD dictations (Hinglish/Kanglish/Tanglish) to normalize severe phonetic ASR distortions of regional brand names and colloquial dosing idioms completely on-device, feeding directly into the same deterministic safety gate.
