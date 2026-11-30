"""Four clinic-floor demo transcripts. No network and no API key required."""

PRESETS = [
    {
        "id": "hinglish_missing_duration",
        "title": "Hinglish · Safety lock",
        "subtitle": "Hindi + English",
        "language": "hi",
        "language_label": "हिन्दी",
        "description": "Antibiotic plus SOS paracetamol. Duration is intentionally missing so the amber safety lock triggers.",
        "transcript": "Ramesh ji, Azithromycin 500 subah khane ke baad. Paracetamol 650 sirf bukhar aane par, aur agar saans phoolne lage toh turant wapas aana.",
    },
    {
        "id": "hinglish_complete",
        "title": "Hinglish · Complete",
        "subtitle": "Hindi + English",
        "language": "hi",
        "language_label": "हिन्दी",
        "description": "Diabetes and blood pressure medicines with a 30-day duration and a dizziness red flag.",
        "transcript": "Sunita devi, Metformin 500 subah aur raat khane ke baad 30 din, Amlodipine 5 subah khane ke baad 30 din. Chakkar aaye toh turant dikhana.",
    },
    {
        "id": "kanglish_opd",
        "title": "Kanglish · OPD",
        "subtitle": "Kannada + English",
        "language": "kn",
        "language_label": "ಕನ್ನಡ",
        "description": "Amoxicillin morning and night after food, pantoprazole on an empty stomach, for 5 days.",
        "transcript": "Manjunath avare, Amoxicillin 500 beligge mattu ratri oota aada mele 5 dina, Pantoprazole 40 beligge khali hotte 5 dina. Jwara jaasti aadre vapas banni.",
    },
    {
        "id": "lasa_safety_test",
        "title": "LASA · Look-alike",
        "subtitle": "Hindi + English",
        "language": "hi",
        "language_label": "हिन्दी",
        "description": "Clonazepam at bedtime — the look-alike alert must be confirmed before approval.",
        "transcript": "Vikram ji, Clonazepam 0.5 raat ko sone se pehle 7 din, aur Pantoprazole 40 subah khali pet 14 din.",
    },
]
