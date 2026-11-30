FROM python:3.11-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

ENV WHISPER_DOWNLOAD_ROOT=/models
ENV PRELOAD_WHISPER=1
RUN mkdir -p /models /app/audio_cache \
    && python -c "from faster_whisper import WhisperModel; WhisperModel('small', device='cpu', compute_type='int8', download_root='/models'); WhisperModel('tiny', device='cpu', compute_type='int8', download_root='/models')"

COPY . .

RUN python -c "import gzip, pathlib, shutil; gz = pathlib.Path('data/indian_drugs.db.gz'); db = pathlib.Path('data/indian_drugs.db'); \
exec('if not db.exists() and gz.exists():\n with gzip.open(gz, \"rb\") as s, db.open(\"wb\") as d:\n  shutil.copyfileobj(s, d)')"

EXPOSE 8000

CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
