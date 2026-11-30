import { AlertCircle, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useVernacularTTS } from '../../hooks/useVernacularTTS';
import { LANGUAGE_LABELS, type SupportedLanguage } from '../../types/prescription';

interface VernacularPlayerProps {
  textToSpeak: string;
  instructionLines?: string[];
  language: SupportedLanguage;
  audioUrl?: string | null;
}

export function VernacularPlayer({
  textToSpeak,
  instructionLines = [],
  language,
  audioUrl,
}: VernacularPlayerProps) {
  const tts = useVernacularTTS(textToSpeak, language);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [filePlaying, setFilePlaying] = useState(false);
  const [filePaused, setFilePaused] = useState(false);
  const [fileProgress, setFileProgress] = useState(0);
  const [fileRate, setFileRate] = useState(1);
  const [fileFailed, setFileFailed] = useState(false);
  const usingFile = Boolean(audioUrl) && !fileFailed;

  useEffect(() => {
    setFilePlaying(false);
    setFilePaused(false);
    setFileProgress(0);
    setFileFailed(false);
  }, [audioUrl]);

  const isPlaying = usingFile ? filePlaying : tts.isPlaying;
  const isPaused = usingFile ? filePaused : tts.isPaused;
  const progress = usingFile ? fileProgress : tts.progress;
  const rate = usingFile ? fileRate : tts.rate;
  const isSupported = usingFile || tts.isSupported;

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

  const lines = instructionLines.length > 0 ? instructionLines : [textToSpeak];
  const activeLineIndex =
    isPlaying && lines.length > 0
      ? Math.min(Math.floor(progress * lines.length), lines.length - 1)
      : -1;

  return (
    <div className="rounded-2xl border border-[#E3E9E3] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(18,59,54,0.04)]">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E3E9E3]">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-[#E5F2EE] text-[#0D9488]">
            <Volume2 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#123B36]">
              Vernacular Audio Guide
            </h2>
            <p className="text-[11px] text-[#74827B]">
              Language: {LANGUAGE_LABELS[language]}
            </p>
          </div>
        </div>

        {usingFile ? (
          <span className="text-[10px] font-semibold text-[#21845A] bg-[#21845A]/10 px-2 py-0.5 rounded-md">
            Clinic audio
          </span>
        ) : (
          <span className="text-[10px] font-medium text-[#9A6719] bg-[#D99A3D]/10 px-2 py-0.5 rounded-md">
            Browser Fallback
          </span>
        )}
      </div>

      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          preload="auto"
          onError={() => setFileFailed(true)}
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

      {(!audioUrl || fileFailed) && (
        <div className="flex items-start gap-2 rounded-xl bg-[#D99A3D]/10 border border-[#D99A3D]/25 p-2.5 text-[11px] text-[#9A6719]">
          <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          <span>
            Browser Fallback. The clinic recording is not available, so this browser will read the card aloud.
          </span>
        </div>
      )}

      {/* Progress Bar */}
      <div className="space-y-1">
        <div className="h-1.5 w-full rounded-full bg-[#E9F0EB] overflow-hidden">
          <div
            className="h-full bg-[#0D9488] transition-all duration-100"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-[#98A49D]">
          <span>
            {isPlaying
              ? isPaused
                ? 'Paused'
                : 'Speaking...'
              : 'Ready to play'}
          </span>
          <span>{Math.round(progress * 100)}%</span>
        </div>
      </div>

      {/* Highlighted Spoken Instruction Lines */}
      <div className="rounded-xl border border-[#E3E9E3] bg-[#F7F7F2]/60 p-3 space-y-1.5">
        {lines.map((line, idx) => {
          const isActive = idx === activeLineIndex;
          return (
            <p
              key={idx}
              className={`font-indic text-xs leading-relaxed rounded-lg px-2 py-1 transition-colors ${
                isActive
                  ? 'bg-[#E5F2EE] text-[#123B36] font-semibold'
                  : 'text-[#173B36]'
              }`}
            >
              {line}
            </p>
          );
        })}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2">
          {isPlaying && !isPaused ? (
            <button
              type="button"
              onClick={pause}
              className="flex items-center gap-2 rounded-xl bg-[#123B36] text-white px-4 py-2 text-xs font-semibold shadow-xs hover:bg-[#174943] cursor-pointer"
            >
              <Pause className="h-3.5 w-3.5" />
              <span>Pause</span>
            </button>
          ) : isPaused ? (
            <button
              type="button"
              onClick={resume}
              className="flex items-center gap-2 rounded-xl bg-[#0D9488] text-white px-4 py-2 text-xs font-semibold shadow-xs hover:bg-[#0B7F75] cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Resume</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={play}
              disabled={!isSupported}
              className="flex items-center gap-2 rounded-xl bg-[#0D9488] text-white px-5 py-2 text-xs font-semibold shadow-xs hover:bg-[#0B7F75] cursor-pointer disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Play Instructions</span>
            </button>
          )}

          {isPlaying && (
            <button
              type="button"
              onClick={stop}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E3E9E3] text-[#74827B] hover:bg-[#F7F7F2] cursor-pointer"
              title="Stop playback"
              aria-label="Stop playback"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Speed Controls */}
        <div className="flex items-center gap-2 text-xs">
          {audioUrl && (
            <a href={audioUrl} download className="font-semibold text-[#0D9488] underline underline-offset-2">
              Download MP3
            </a>
          )}
          <span className="text-[10px] text-[#98A49D] mr-1">Speed:</span>
          {[0.8, 1.0, 1.2].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setRate(s)}
              className={`px-2 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                rate === s
                  ? 'bg-[#123B36] text-white'
                  : 'bg-[#F7F7F2] text-[#74827B] hover:bg-[#E9F0EB]'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      {!isSupported && (
        <div className="flex items-center gap-2 text-xs text-[#DC5252]">
          <VolumeX className="h-4 w-4 shrink-0" />
          <span>Browser does not support SpeechSynthesis playback.</span>
        </div>
      )}
    </div>
  );
}
