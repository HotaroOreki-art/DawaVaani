import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Moon,
  Pause,
  PhoneCall,
  Play,
  RotateCcw,
  Sun,
  Sunrise,
  Utensils,
  Volume2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  getAllInstructionText,
  getEmergencyText,
  getMedicationInstructionText,
  getPatientHeader,
  getTranslation,
  sosInstruction,
} from '../../data/demoTranslations';
import { useDemoStore } from '../../hooks/useDemoStore';
import { useVernacularTTS } from '../../hooks/useVernacularTTS';
import { LANGUAGE_LABELS, LANGUAGE_NATIVE, type SupportedLanguage } from '../../types/prescription';

export function PatientMobilePage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { getConsultation, state } = useDemoStore();
  const [lang, setLang] = useState<SupportedLanguage>(state.selectedLanguage);

  const consultation = token ? getConsultation(token) : null;
  const prescription = consultation?.prescription ?? state.consultations[0]?.prescription;

  const t = getTranslation(lang);
  const header = getPatientHeader(lang);
  const emergencyText =
    prescription?.red_flag_text && prescription.target_language === lang
      ? prescription.red_flag_text
      : prescription?.red_flag_symptom || prescription?.red_flags.join('. ') || getEmergencyText(lang);
  const spokenText = prescription
    ? `${getAllInstructionText(prescription.medications, lang)} ${emergencyText}`
    : '';

  const tts = useVernacularTTS(spokenText, lang);
  const clinicAudio =
    prescription?.audio_url && prescription.target_language === lang ? prescription.audio_url : null;
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [filePlaying, setFilePlaying] = useState(false);
  const [filePaused, setFilePaused] = useState(false);
  const [fileProgress, setFileProgress] = useState(0);
  const [fileRate, setFileRate] = useState(1);
  const usingFile = Boolean(clinicAudio);

  useEffect(() => {
    setFilePlaying(false);
    setFilePaused(false);
    setFileProgress(0);
  }, [clinicAudio]);

  const isPlaying = usingFile ? filePlaying : tts.isPlaying;
  const isPaused = usingFile ? filePaused : tts.isPaused;
  const progress = usingFile ? fileProgress : tts.progress;
  const rate = usingFile ? fileRate : tts.rate;
  const isSupported = usingFile || tts.isSupported;
  const voiceAvailable = usingFile || tts.voiceAvailable;

  const play = () => {
    if (!usingFile) {
      tts.play();
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = fileRate;
    void audio.play();
    setFilePlaying(true);
    setFilePaused(false);
  };
  const pause = () => {
    if (!usingFile) {
      tts.pause();
      return;
    }
    audioRef.current?.pause();
    setFilePaused(true);
  };
  const resume = () => {
    if (!usingFile) {
      tts.resume();
      return;
    }
    void audioRef.current?.play();
    setFilePaused(false);
  };
  const stop = () => {
    if (!usingFile) {
      tts.stop();
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setFilePlaying(false);
    setFilePaused(false);
    setFileProgress(0);
  };
  const setRate = (next: number) => {
    if (!usingFile) {
      tts.setRate(next);
      return;
    }
    setFileRate(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  if (!prescription) {
    return (
      <div className="min-h-screen bg-[#F7F7F2] p-6 flex flex-col items-center justify-center text-center">
        <p className="text-sm font-semibold text-[#123B36]">Prescription Not Found</p>
        <button
          onClick={() => navigate('/')}
          className="mt-4 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          Return to Clinic Dashboard
        </button>
      </div>
    );
  }

  const isVerified = prescription.status === 'VERIFIED';

  return (
    <div className="min-h-screen bg-[#F7F7F2] text-[#173B36] pb-12">
      {/* Top Clinic Branding Bar */}
      <header className="sticky top-0 z-20 border-b border-[#E3E9E3] bg-white/95 backdrop-blur-sm px-4 py-3">
        <div className="mx-auto max-w-md flex items-center justify-between gap-2">
          <button
            onClick={() => navigate('/deliver')}
            className="flex items-center gap-1 text-xs font-medium text-[#74827B] hover:text-[#123B36] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#123B36] text-white">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                <path
                  d="M6 12V10M10 15V7M14 17V5M18 13V9"
                  stroke="#E5F2EE"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <circle cx="18" cy="16.5" r="2.4" fill="#0D9488" />
              </svg>
            </div>
            <span className="text-sm font-bold text-[#123B36]">DawaVaani</span>
          </div>

          <span
            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
              isVerified
                ? 'text-[#21845A] bg-[#E9F0EB]'
                : 'text-[#9A6719] bg-[#D99A3D]/15'
            }`}
          >
            {isVerified ? 'Demo Verified' : 'Preview Only'}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-md p-4 space-y-5">
        {/* Synthetic / Preview Banner */}
        <div className="rounded-xl border border-[#D99A3D]/35 bg-[#D99A3D]/10 px-3 py-2 text-center text-[11px] font-semibold text-[#9A6719]">
          SYNTHETIC DEMO DATA — NOT FOR CLINICAL USE
          {!isVerified && ' · PREVIEW ONLY (UNAPPROVED DRAFT)'}
        </div>

        {/* Patient Page Header */}
        <div className="text-center space-y-1">
          <h1 className="font-indic text-2xl font-bold tracking-tight text-[#123B36]">
            {header.title}
          </h1>
          <p className="font-indic text-xs text-[#74827B]">{header.subtitle}</p>
        </div>

        {/* Vernacular Language Switcher */}
        <div className="grid grid-cols-5 gap-1.5 p-1 rounded-2xl bg-white border border-[#E3E9E3]">
          {(['en', 'hi', 'kn', 'mr', 'ta'] as SupportedLanguage[]).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => {
                setLang(l);
                stop();
              }}
              className={`py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                lang === l
                  ? 'bg-[#123B36] text-white shadow-xs'
                  : 'text-[#74827B] hover:text-[#123B36]'
              }`}
            >
              <span className="font-indic">{LANGUAGE_NATIVE[l]}</span>
            </button>
          ))}
        </div>

        {/* Big Primary Listen Card */}
        <div className="rounded-3xl border border-[#0D9488]/30 bg-gradient-to-b from-[#E5F2EE] to-white p-5 text-center space-y-3.5 shadow-md">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0D9488]">
              Spoken Guidance ({LANGUAGE_LABELS[lang]})
            </p>
            <p className="text-xs text-[#74827B]">
              Tap below to listen to your medicines and timings.
            </p>
          </div>

          {/* Large Audio Action Button */}
          <div className="flex items-center justify-center gap-3">
            {isPlaying && !isPaused ? (
              <button
                type="button"
                onClick={pause}
                className="flex items-center justify-center gap-2.5 rounded-full bg-[#123B36] hover:bg-[#174943] text-white px-7 py-3.5 text-sm font-bold shadow-lg transition-transform active:scale-95 cursor-pointer"
              >
                <Pause className="h-5 w-5" />
                <span>Pause Audio</span>
              </button>
            ) : isPaused ? (
              <button
                type="button"
                onClick={resume}
                className="flex items-center justify-center gap-2.5 rounded-full bg-[#0D9488] hover:bg-[#0B7F75] text-white px-7 py-3.5 text-sm font-bold shadow-lg transition-transform active:scale-95 cursor-pointer"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>Resume Audio</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={play}
                disabled={!isSupported}
                className="flex items-center justify-center gap-2.5 rounded-full bg-[#0D9488] hover:bg-[#0B7F75] text-white px-8 py-3.5 text-sm font-bold shadow-lg transition-transform active:scale-95 cursor-pointer disabled:opacity-50"
              >
                <Volume2 className="h-5 w-5" />
                <span className="font-indic font-bold">Listen / सुनें / ಕೇಳಿ</span>
              </button>
            )}

            {isPlaying && (
              <button
                type="button"
                onClick={stop}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white border border-[#E3E9E3] text-[#74827B] shadow-xs cursor-pointer"
                title="Stop playback"
                aria-label="Stop playback"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Playback Speed Selector */}
          <div className="flex items-center justify-center gap-1.5 pt-1">
            <span className="text-[11px] text-[#74827B] mr-1">Speed:</span>
            {[0.8, 1.0, 1.2].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setRate(s)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  rate === s
                    ? 'bg-[#123B36] text-white'
                    : 'bg-white border border-[#E3E9E3] text-[#74827B]'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>

          {clinicAudio && (
            <audio
              ref={audioRef}
              src={clinicAudio}
              preload="auto"
              onTimeUpdate={(event) => {
                const audio = event.currentTarget;
                setFileProgress(audio.duration ? audio.currentTime / audio.duration : 0);
              }}
              onEnded={() => {
                setFilePlaying(false);
                setFilePaused(false);
                setFileProgress(0);
              }}
            />
          )}

          {isPlaying && (
            <div className="h-1.5 w-full rounded-full bg-[#CFD9CF] overflow-hidden">
              <div
                className="h-full bg-[#0D9488] transition-all duration-100"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          )}

          {isSupported && !voiceAvailable && !usingFile && (
            <p className="flex items-center justify-center gap-1 text-[11px] text-[#9A6719]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>Using browser fallback voice for {LANGUAGE_LABELS[lang]}.</span>
            </p>
          )}
        </div>

        {/* Medicines List */}
        <div className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#74827B]">
            Daily Medicines ({prescription.medications.filter((med) => !med.as_needed).length})
          </h2>

          {prescription.medications.filter((med) => !med.as_needed).map((med, idx) => {
            const instr = med.localized_instruction || getMedicationInstructionText(med, lang);

            return (
              <div
                key={med.id || idx}
                className="rounded-2xl border border-[#E3E9E3] bg-white p-4 space-y-3 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-base text-[#123B36]">
                      {med.drug_name}
                    </h3>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      {med.strength && (
                        <span className="text-xs font-bold text-[#0D9488] bg-[#E5F2EE] px-2 py-0.5 rounded-md">
                          {med.strength}
                        </span>
                      )}
                      <span className="text-xs text-[#74827B]">
                        {med.dose_per_intake ?? '?'} {(med.form ?? 'tablet').toLowerCase()}(s)
                      </span>
                    </div>
                  </div>

                  {med.duration_days && (
                    <span className="text-xs font-semibold text-[#74827B] bg-[#F7F7F2] px-2 py-1 rounded-lg shrink-0">
                      {t.duration(med.duration_days)}
                    </span>
                  )}
                </div>

                {med.as_needed ? (
                  <div className="rounded-xl border border-[#D99A3D] bg-[#D99A3D]/10 px-3 py-3 text-center">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A6719]">AS NEEDED (SOS)</p>
                    <p className="mt-1 font-indic text-sm font-semibold text-[#123B36]">
                      {sosInstruction(med.as_needed_reason, lang)}
                    </p>
                  </div>
                ) : (
                <div className="grid grid-cols-3 gap-2">
                  <div
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center ${
                      med.schedule.morning
                        ? 'border-[#0D9488] bg-[#E5F2EE] text-[#123B36] font-bold'
                        : 'border-[#E3E9E3] bg-[#F7F7F2]/50 text-[#98A49D] opacity-40'
                    }`}
                  >
                    <Sunrise className="h-5 w-5 mb-1 text-[#0D9488]" />
                    <span className="text-xs font-indic">{t.times.morning}</span>
                    <span className="text-[10px]">
                      {med.schedule.morning ? `${med.dose_per_intake ?? 1} dose` : '—'}
                    </span>
                  </div>

                  <div
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center ${
                      med.schedule.afternoon
                        ? 'border-[#0D9488] bg-[#E5F2EE] text-[#123B36] font-bold'
                        : 'border-[#E3E9E3] bg-[#F7F7F2]/50 text-[#98A49D] opacity-40'
                    }`}
                  >
                    <Sun className="h-5 w-5 mb-1 text-[#0D9488]" />
                    <span className="text-xs font-indic">{t.times.afternoon}</span>
                    <span className="text-[10px]">
                      {med.schedule.afternoon ? `${med.dose_per_intake ?? 1} dose` : '—'}
                    </span>
                  </div>

                  <div
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center ${
                      med.schedule.night
                        ? 'border-[#0D9488] bg-[#E5F2EE] text-[#123B36] font-bold'
                        : 'border-[#E3E9E3] bg-[#F7F7F2]/50 text-[#98A49D] opacity-40'
                    }`}
                  >
                    <Moon className="h-5 w-5 mb-1 text-[#0D9488]" />
                    <span className="text-xs font-indic">{t.times.night}</span>
                    <span className="text-[10px]">
                      {med.schedule.night ? `${med.dose_per_intake ?? 1} dose` : '—'}
                    </span>
                  </div>
                </div>
                )}

                {/* Meal relation & instruction */}
                <div className="pt-2 border-t border-[#E3E9E3] space-y-1">
                  {med.meal_relation !== 'UNKNOWN' && (
                    <div className="flex items-center gap-1.5 text-xs text-[#123B36] font-semibold">
                      <Utensils className="h-3.5 w-3.5 text-[#0D9488]" />
                      <span className="font-indic">{t.mealRelation[med.meal_relation]}</span>
                    </div>
                  )}
                  <p className="font-indic text-xs text-[#74827B]">{instr}</p>
                </div>
              </div>
            );
          })}
        </div>

        {prescription.medications.some((med) => med.as_needed) && (
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0B7F75]">
              Only When Needed (SOS)
            </h2>
            {prescription.medications.filter((med) => med.as_needed).map((med, idx) => (
              <div key={med.id || idx} className="rounded-2xl border border-[#0D9488]/40 bg-[#E5F2EE] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-base text-[#123B36]">{med.drug_name}</h3>
                  <span className="rounded-full bg-[#D99A3D]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#9A6719]">
                    Only when needed
                  </span>
                </div>
                <p className="text-xs text-[#74827B]">
                  {med.strength} · {med.dose_per_intake ?? 1} {(med.form ?? 'tablet').toLowerCase()}
                </p>
                <p className="font-indic text-sm font-semibold text-[#123B36]">
                  {sosInstruction(med.as_needed_reason, lang)}
                </p>
                {med.meal_relation !== 'UNKNOWN' && (
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#123B36]">
                    <Utensils className="h-3.5 w-3.5 text-[#0D9488]" />
                    <span className="font-indic">{t.mealRelation[med.meal_relation]}</span>
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {(prescription.general_instructions ?? []).length > 0 && (
          <div className="rounded-2xl border border-[#E3E9E3] bg-white p-4 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#74827B]">General Instructions</h2>
            <ul className="space-y-1 text-sm text-[#123B36]">
              {(prescription.general_instructions ?? []).map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Emergency & Return-to-Clinician Section */}
        <div className="rounded-2xl border-2 border-[#DC5252]/40 bg-[#DC5252]/10 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-[#DC5252]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <h2 className="font-indic text-xs font-bold uppercase tracking-wider">
              {t.emergencyLabel} &amp; When to Return
            </h2>
          </div>

          {prescription.red_flags.length > 0 && (
            <ul className="space-y-1 text-xs font-semibold text-[#DC5252]">
              {prescription.red_flags.map((flag, idx) => (
                <li key={idx}>• {flag}</li>
              ))}
            </ul>
          )}

          <p className="font-indic text-xs text-[#173B36] leading-relaxed">
            {emergencyText}
          </p>

          <div className="pt-2 border-t border-[#DC5252]/15 flex items-center justify-between text-xs text-[#123B36] font-semibold">
            <span className="inline-flex items-center gap-1.5 text-[#DC5252]">
              <PhoneCall className="h-3.5 w-3.5" /> Return to Clinic / Doctor
            </span>
            <span className="text-[11px] text-[#74827B]">If symptoms worsen or persist</span>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-[11px] text-[#98A49D] pt-2 space-y-1">
          <p>Prescription ID: {prescription.id}</p>
          <p>DawaVaani • Synthetic Prototype View</p>
        </div>
      </main>
    </div>
  );
}
