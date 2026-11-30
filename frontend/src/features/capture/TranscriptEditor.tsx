import { Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { StatusBadge } from '../../components/shared/StatusBadge';

interface TranscriptEditorProps {
  transcript: string;
  sourceLanguage: string;
  originalTranscript: string;
  parsing?: boolean;
  onChange: (next: string) => void;
  onReset: () => void;
  onParse: () => void;
}

export function TranscriptEditor({
  transcript,
  sourceLanguage,
  originalTranscript,
  parsing = false,
  onChange,
  onReset,
  onParse,
}: TranscriptEditorProps) {
  const isEdited = transcript !== originalTranscript;

  return (
    <div className="rounded-2xl border border-[#E3E9E3] bg-white p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E3E9E3]">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#74827B]">
            Recognized Transcript
          </span>
          <StatusBadge variant="neutral">{sourceLanguage}</StatusBadge>
          <StatusBadge variant={isEdited ? 'warning' : 'success'} dot>
            {isEdited ? 'EDITED LOCALLY' : 'READY TO PARSE'}
          </StatusBadge>
        </div>

        <div className="flex items-center gap-2">
          {isEdited && originalTranscript && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E9E3] px-2.5 py-1 text-xs text-[#74827B] hover:text-[#173B36] hover:bg-[#F7F7F2] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
          <button
            type="button"
            onClick={onParse}
            disabled={parsing || !transcript.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#0D9488] bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B7F75] transition-colors cursor-pointer disabled:opacity-50"
          >
            {parsing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>{parsing ? 'Parsing…' : 'Parse Prescription'}</span>
          </button>
        </div>
      </div>

      <textarea
        rows={5}
        value={transcript}
        onChange={(event) => onChange(event.target.value)}
        className="font-indic w-full rounded-xl border border-[#E3E9E3] p-3.5 text-sm leading-relaxed text-[#173B36] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30"
        placeholder="Dictate with Wispr Flow, record with the microphone, or paste a consultation…"
      />

      <p className="text-[11px] text-[#74827B]">
        Edit the words freely, then parse. Stage 02 is where the doctor confirms anything the safety engine flags.
      </p>
    </div>
  );
}
