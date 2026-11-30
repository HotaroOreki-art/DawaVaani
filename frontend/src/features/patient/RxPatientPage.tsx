import { AlertCircle, Download, Loader2, Pause, Play, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  getPrescription,
  renderCard,
  type ApprovePayload,
  type SavedPrescription,
} from '../../services/dawavaaniApi';
import { decodeSharePayload } from '../../services/shareCard';
import type { SupportedLanguage } from '../../types/prescription';

const RATES = [0.75, 1.0, 1.25, 1.5, 2.0] as const;

const LANGUAGES: Array<{ code: SupportedLanguage; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'mr', label: 'मराठी (Marathi)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
];

const WARNING_HEADING: Record<SupportedLanguage, string> = {
  en: 'Come back to the clinic if',
  hi: 'क्लिनिक वापस आएँ अगर',
  kn: 'ಕ್ಲಿನಿಕ್‌ಗೆ ಹಿಂತಿರುಗಿ',
  mr: 'क्लिनिकमध्ये परत या जर',
  ta: 'மருத்துவமனைக்கு திரும்புங்கள்',
};

function formatRate(value: number): string {
  return Number.isInteger(value) ? `${value.toFixed(1)}x` : `${value}x`;
}

export function RxPatientPage() {
  const { rxId = '' } = useParams();
  const [card, setCard] = useState<SavedPrescription | null>(null);
  const [sharedPayload, setSharedPayload] = useState<ApprovePayload | null>(null);
  const [lang, setLang] = useState<SupportedLanguage>('hi');
  const [switching, setSwitching] = useState(false);
  const [missing, setMissing] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [fileFailed, setFileFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState<number>(1.0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const loadInitial = useCallback(() => {
    setLoadAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setCard(null);
    setMissing(false);
    setFileFailed(false);
    setPlaying(false);

    const decoded = decodeSharePayload(window.location.hash);
    setSharedPayload(decoded);

    const request = decoded
      ? renderCard({ ...decoded, rx_id: rxId || 'shared' })
      : getPrescription(rxId);

    request
      .then((row) => {
        if (cancelled) return;
        setCard(row);
        const initial = (['en', 'hi', 'kn', 'mr', 'ta'].includes(row.language)
          ? row.language
          : 'en') as SupportedLanguage;
        setLang(initial);
        document.documentElement.lang = initial;
      })
      .catch(() => {
        if (!cancelled) setMissing(true);
      });

    return () => {
      cancelled = true;
    };
  }, [rxId, loadAttempt]);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    window.speechSynthesis?.cancel();
    setPlaying(false);
  };

  const handleLanguageSwitch = async (next: SupportedLanguage) => {
    if (next === lang || switching) return;
    stopAudio();
    setSwitching(true);
    setFileFailed(false);
    try {
      const updated = sharedPayload
        ? await renderCard({ ...sharedPayload, rx_id: rxId || 'shared', language: next })
        : await getPrescription(rxId, next);
      setCard(updated);
      setLang(next);
      document.documentElement.lang = next;
    } catch {
      /* keep current card if request fails */
    } finally {
      setSwitching(false);
    }
  };

  const audioUrl = card?.audio_url ?? null;
  const usingFile = Boolean(audioUrl) && !fileFailed;

  const play = () => {
    if (usingFile && audioRef.current) {
      audioRef.current.playbackRate = rate;
      void audioRef.current.play();
      setPlaying(true);
      return;
    }
    if (!card?.patient_script_local || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(card.patient_script_local);
    utterance.rate = rate;
    utterance.onend = () => setPlaying(false);
    window.speechSynthesis.speak(utterance);
    setPlaying(true);
  };

  const pause = () => {
    if (usingFile) audioRef.current?.pause();
    else window.speechSynthesis?.cancel();
    setPlaying(false);
  };

  const chooseRate = (next: number) => {
    setRate(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  if (missing) {
    return (
      <main className="min-h-screen bg-[#F7F7F2] px-4 py-16 text-center space-y-4">
        <p className="text-lg font-bold text-[#123B36]">
          {sharedPayload
            ? 'Could not reach the clinic audio server yet.'
            : 'This prescription link is not on this clinic computer.'}
        </p>
        <p className="text-sm text-[#74827B] max-w-sm mx-auto">
          {sharedPayload
            ? 'The server may be waking up. Tap retry in a few seconds to load your medicine card.'
            : 'Ask the clinic to approve the card again, then scan the new QR code.'}
        </p>
        {sharedPayload && (
          <button
            type="button"
            onClick={loadInitial}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#0B7F75] text-white px-4 py-2.5 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Try Again</span>
          </button>
        )}
      </main>
    );
  }

  if (!card) {
    return (
      <main className="min-h-screen bg-[#F7F7F2] px-4 py-16 text-center space-y-2">
        <Loader2 className="h-6 w-6 animate-spin text-[#0D9488] mx-auto" />
        <p className="text-sm font-medium text-[#123B36]">Opening your medicine card…</p>
        <p className="text-xs text-[#74827B]">Preparing audio instructions in your language.</p>
      </main>
    );
  }

  const sections = card.localized_card.sections ?? [];
  const blocks = sections.length
    ? sections
    : [
        { id: 'daily', title: 'Daily Medicines', lines: card.localized_card.daily_medicines ?? [] },
        { id: 'sos', title: 'Only When Needed (SOS)', lines: card.localized_card.sos_medicines ?? [] },
        {
          id: 'general',
          title: 'General Instructions',
          lines: card.localized_card.general_instructions ?? card.general_instructions,
        },
        {
          id: 'warning',
          title: 'Red-Flag Warning',
          lines: card.localized_card.red_flag_text ? [card.localized_card.red_flag_text] : [],
        },
      ];

  return (
    <main className="min-h-screen bg-[#F7F7F2] text-[#173B36] pb-12">
      <div className="mx-auto max-w-md px-4 py-6 space-y-5">
        <header className="text-center space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0D9488]">DawaVaani</p>
          <h1 className="text-2xl font-bold text-[#123B36]">
            {card.patient_name || card.localized_card.patient_name || 'Your Medicines'}
          </h1>
          <p className="text-xs text-[#74827B]">
            {card.language_label} dosing card · ID {card.rx_id}
          </p>
        </header>

        {/* 5-Language Selector Bar */}
        <nav
          aria-label="Choose patient language"
          className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[#E3E9E3] bg-white p-2 shadow-xs"
        >
          {LANGUAGES.map((item) => {
            const active = lang === item.code;
            return (
              <button
                key={item.code}
                type="button"
                disabled={switching}
                onClick={() => void handleLanguageSwitch(item.code)}
                aria-pressed={active}
                className={`font-indic rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                  active
                    ? 'bg-[#123B36] text-white shadow-xs'
                    : 'bg-[#F7F7F2] text-[#173B36] hover:bg-[#E5F2EE]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Giant Audio Player */}
        <section className="rounded-3xl bg-[#123B36] text-white p-5 text-center space-y-4 shadow-md">
          <button
            type="button"
            disabled={switching}
            onClick={playing ? pause : play}
            className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#0D9488] hover:bg-[#0B7F75] text-white shadow-lg transition-transform active:scale-95 cursor-pointer disabled:opacity-60"
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {switching ? (
              <Loader2 className="h-8 w-8 animate-spin" />
            ) : playing ? (
              <Pause className="h-8 w-8" />
            ) : (
              <Play className="h-8 w-8 fill-current" />
            )}
          </button>

          <p className="text-sm font-semibold">
            {switching
              ? 'Loading audio & card…'
              : playing
                ? `Playing (${card.language_label})`
                : `Play ${card.language_label} Instructions`}
          </p>

          {/* Playback Speed Selector */}
          <div className="flex flex-wrap items-center justify-center gap-1.5" role="group" aria-label="Playback speed">
            {RATES.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => chooseRate(value)}
                aria-pressed={rate === value}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  rate === value ? 'bg-white text-[#123B36]' : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {formatRate(value)}
              </button>
            ))}
          </div>

          {audioUrl && (
            <div>
              <a
                href={audioUrl}
                download={`dawavaani-${card.rx_id}-${lang}.mp3`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-semibold text-[#E5F2EE] transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download MP3</span>
              </a>
            </div>
          )}

          {audioUrl && (
            <audio
              key={audioUrl}
              ref={audioRef}
              src={audioUrl}
              preload="auto"
              onLoadedMetadata={() => {
                if (audioRef.current) audioRef.current.playbackRate = rate;
              }}
              onError={() => setFileFailed(true)}
              onEnded={() => setPlaying(false)}
            />
          )}

          {(!audioUrl || fileFailed) && !switching && (
            <p className="flex items-start justify-center gap-1.5 text-left text-[11px] text-[#F3D7A1]">
              <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
              <span>Browser Fallback. The clinic recording did not load, so this phone will read the card aloud.</span>
            </p>
          )}
        </section>

        {/* 4-Block Localized Card */}
        {blocks.map((block) => {
          const lines = (block.lines ?? []).filter((line) => line && line !== block.title);
          if (!lines.length && block.id !== 'warning') return null;
          const warning = block.id === 'warning';
          const sos = block.id === 'sos';
          return (
            <section
              key={block.id}
              className={`rounded-2xl border p-4 space-y-2 ${
                warning
                  ? 'border-[#DC5252]/40 bg-[#DC5252]/10'
                  : sos
                    ? 'border-[#0D9488]/40 bg-[#E5F2EE]/60'
                    : 'border-[#E3E9E3] bg-white'
              }`}
            >
              <h2
                className={`font-indic text-xs font-bold uppercase tracking-wider ${
                  warning ? 'text-[#DC5252]' : sos ? 'text-[#0D9488]' : 'text-[#123B36]'
                }`}
              >
                {warning ? WARNING_HEADING[lang] : block.title}
              </h2>
              <ul className="space-y-1.5">
                {(lines.length ? lines : [block.title]).map((line) => (
                  <li key={line} className="font-indic text-sm leading-relaxed">
                    {line}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
