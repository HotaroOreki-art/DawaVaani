import { Loader2, Mic, MicOff, Sparkles, Square } from 'lucide-react';
import { StatusBadge, type BadgeVariant } from '../../components/shared/StatusBadge';
import type { VoiceCaptureState } from '../../hooks/useVoiceCapture';

const WAVEFORM_BARS = [
  { height: 'h-3', delay: '0ms' },
  { height: 'h-5', delay: '180ms' },
  { height: 'h-7', delay: '360ms' },
  { height: 'h-4', delay: '540ms' },
  { height: 'h-6', delay: '720ms' },
];

interface VoiceCapturePanelProps {
  captureState: VoiceCaptureState;
  statusMessage: string;
  isSpeechSupported: boolean;
  onStartMic: () => void;
  onStopMic: () => void;
  onSimulateSample: () => void;
}

const STATE_BADGE: Record<VoiceCaptureState, { variant: BadgeVariant; label: string }> = {
  ready: { variant: 'neutral', label: 'READY · LOCAL WHISPER MIC OR PRESET' },
  listening: { variant: 'teal', label: 'RECORDING · LOCAL WHISPER' },
  processing: { variant: 'warning', label: 'TRANSCRIBING · LOCAL WHISPER' },
  error: { variant: 'warning', label: 'MIC UNAVAILABLE · USE A PRESET' },
};

export function VoiceCapturePanel({
  captureState,
  statusMessage,
  isSpeechSupported,
  onStartMic,
  onStopMic,
  onSimulateSample,
}: VoiceCapturePanelProps) {
  const isListening = captureState === 'listening';
  const isProcessing = captureState === 'processing';
  const badge = STATE_BADGE[captureState];

  const handleMicClick = () => {
    if (isListening) {
      onStopMic();
    } else {
      onStartMic();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E3E9E3] bg-[#F7F7F2]/80 px-4 py-8 sm:px-8 sm:py-9 text-center">
      <div className="mb-5">
        <StatusBadge variant={badge.variant} dot>
          {badge.label}
        </StatusBadge>
      </div>

      <div className="flex items-center justify-center gap-5 sm:gap-8">
        <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
          {WAVEFORM_BARS.map((bar, idx) => (
            <span
              key={`left-${idx}`}
              style={{ animationDelay: bar.delay }}
              className={`w-1 rounded-full transition-colors duration-300 ${bar.height} ${
                isListening ? 'bg-[#0D9488] dv-wave-bar' : 'bg-[#CFD9CF]'
              }`}
            />
          ))}
        </div>

        <div className="relative flex items-center justify-center">
          {isListening && (
            <>
              <span
                aria-hidden="true"
                className="absolute h-28 w-28 rounded-full border border-[#0D9488]/35 bg-[#0D9488]/10 dv-pulse-ring"
              />
              <span
                aria-hidden="true"
                className="absolute h-28 w-28 rounded-full border border-[#0D9488]/25 bg-[#0D9488]/5 dv-pulse-ring-delayed"
              />
            </>
          )}

          <button
            type="button"
            onClick={handleMicClick}
            disabled={isProcessing}
            aria-pressed={isListening}
            aria-label={
              isListening
                ? 'Stop recording and transcribe with local Whisper'
                : 'Record consultation with local Whisper'
            }
            className={`group relative z-10 flex h-20 w-20 sm:h-[88px] sm:w-[88px] cursor-pointer items-center justify-center rounded-full transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-4 disabled:opacity-60 ${
              isListening
                ? 'bg-[#DC5252] text-white shadow-[0_12px_30px_-8px_rgba(220,82,82,0.45)] scale-[1.03]'
                : isSpeechSupported
                  ? 'bg-[#0D9488] text-white shadow-[var(--dv-shadow-mic)] hover:bg-[#0B7F75] hover:scale-[1.03]'
                  : 'bg-[#123B36] text-white shadow-md hover:bg-[#174943]'
            }`}
          >
            {isProcessing ? (
              <Loader2 className="h-7 w-7 animate-spin" />
            ) : isListening ? (
              <Square className="h-7 w-7 fill-current" />
            ) : isSpeechSupported ? (
              <Mic className="h-8 w-8 transition-transform group-hover:scale-105" />
            ) : (
              <MicOff className="h-7 w-7" />
            )}
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
          {[...WAVEFORM_BARS].reverse().map((bar, idx) => (
            <span
              key={`right-${idx}`}
              style={{ animationDelay: bar.delay }}
              className={`w-1 rounded-full transition-colors duration-300 ${bar.height} ${
                isListening ? 'bg-[#0D9488] dv-wave-bar' : 'bg-[#CFD9CF]'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="mt-5 max-w-md space-y-1.5">
        <p className="text-sm font-semibold text-[#123B36]">
          {isListening
            ? 'Recording consultation…'
            : isProcessing
              ? 'Transcribing locally with faster-whisper…'
              : "Start with the doctor's voice"}
        </p>
        <p className="text-xs text-[#74827B] leading-relaxed">{statusMessage}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onSimulateSample}
          disabled={isProcessing || isListening}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D9488]/40 bg-white hover:bg-[#E5F2EE] px-3.5 py-2 text-xs font-semibold text-[#0D9488] transition-colors cursor-pointer disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Load 1-Click Demo Sample</span>
        </button>
      </div>
    </div>
  );
}
