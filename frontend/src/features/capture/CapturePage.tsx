import { ArrowRight, ClipboardList, FileCheck2, ShieldCheck, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { WorkflowStepper } from '../../components/layout/WorkflowStepper';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useDemoStore } from '../../hooks/useDemoStore';
import { useVoiceCapture } from '../../hooks/useVoiceCapture';
import { parseTranscript, type ApiParseResponse } from '../../services/dawavaaniApi';
import { consultationFromParse } from '../../services/mapParsed';
import { DemoScenarioPicker, type ScenarioCard } from './DemoScenarioPicker';
import { TranscriptEditor } from './TranscriptEditor';
import { VoiceCapturePanel } from './VoiceCapturePanel';

export function CapturePage() {
  const navigate = useNavigate();
  const {
    state,
    activeConsultation,
    startBlankConsultation,
    updateTranscript,
    updateStatus,
    upsertConsultation,
  } = useDemoStore();
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const scenarios: ScenarioCard[] = state.presets.map((preset) => ({
    id: preset.id,
    title: preset.title,
    subtitle: preset.subtitle,
    languageSymbol: preset.language_label,
    shortDescription: preset.description,
  }));

  const applyParsed = (parsed: ApiParseResponse, presetId?: string) => {
    const preset = state.presets.find((item) => item.id === presetId) ?? null;
    upsertConsultation(consultationFromParse(parsed, preset));
  };

  const handleSelectScenario = async (scenario: ScenarioCard) => {
    const preset = state.presets.find((item) => item.id === scenario.id);
    if (!preset) return;
    setParsing(true);
    setParseError(null);
    try {
      const parsed = await parseTranscript(preset.transcript, preset.language);
      applyParsed(parsed, preset.id);
    } catch (error) {
      setParseError(error instanceof Error ? error.message : 'Could not parse this preset.');
    } finally {
      setParsing(false);
    }
  };

  const handleClearSelection = () => {
    startBlankConsultation();
  };

  const handleTranscriptChange = (text: string) => {
    if (activeConsultation) {
      updateTranscript(activeConsultation.id, text);
    } else {
      const id = startBlankConsultation();
      updateTranscript(id, text);
    }
  };

  const handleParsedFromMic = (parsed: ApiParseResponse) => {
    applyParsed(parsed);
  };

  const handleParseCurrent = async () => {
    const text = activeConsultation?.prescription.source_transcript ?? '';
    if (!text.trim()) return;
    setParsing(true);
    setParseError(null);
    try {
      const language = activeConsultation?.prescription.language_code || 'hi';
      const parsed = await parseTranscript(text, language);
      const preset = state.presets.find((item) => item.id === activeConsultation?.scenarioId) ?? null;
      upsertConsultation(consultationFromParse({ ...parsed, transcript: text }, preset));
    } catch (error) {
      setParseError(error instanceof Error ? error.message : 'Could not parse this transcript.');
    } finally {
      setParsing(false);
    }
  };

  const handleResetTranscript = () => {
    const preset = state.presets.find((item) => item.id === activeConsultation?.scenarioId);
    if (activeConsultation && preset) {
      updateTranscript(activeConsultation.id, preset.transcript);
    }
  };

  const {
    captureState,
    statusMessage,
    isSpeechSupported,
    startLiveMic,
    stopListening,
    runSimulatedExtraction,
  } = useVoiceCapture({
    onTranscriptUpdate: handleTranscriptChange,
    onParsed: handleParsedFromMic,
    onSimulateSample: () => {
      const preset = state.presets.find((item) => item.id === 'hinglish_missing_duration') ?? state.presets[0];
      if (preset) {
        void handleSelectScenario({
          id: preset.id,
          title: preset.title,
          subtitle: preset.subtitle,
          languageSymbol: preset.language_label,
          shortDescription: preset.description,
        });
      }
    },
  });

  const handleContinueToReview = () => {
    if (activeConsultation && activeConsultation.status === 'DRAFT') {
      updateStatus(activeConsultation.id, 'REVIEWING');
    }
    navigate('/review');
  };

  const preset = state.presets.find((item) => item.id === activeConsultation?.scenarioId);
  const isApproved = activeConsultation?.status === 'VERIFIED';

  return (
    <div className="mx-auto max-w-[1280px] p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0D9488]">
            STAGE 01 — CAPTURE
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#123B36]">
            Make every instruction understood.
          </h1>
          <p className="mt-1.5 text-sm text-[#74827B] max-w-2xl leading-relaxed">
            Record the consultation, paste Wispr Flow dictation, or open a demo preset. The local parser structures the medicines for clinician review.
          </p>
        </div>

        <StatusBadge variant="warning" dot>
          LOCAL PARSER · NOT FOR UNSUPERVISED USE
        </StatusBadge>
      </div>

      <WorkflowStepper activeStage="CAPTURE" isApproved={isApproved} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-[#E3E9E3] bg-white p-5 sm:p-6 space-y-6 shadow-[0_1px_2px_rgba(18,59,54,0.04)]">
            <VoiceCapturePanel
              captureState={captureState}
              statusMessage={statusMessage}
              isSpeechSupported={isSpeechSupported}
              onStartMic={() => void startLiveMic()}
              onStopMic={stopListening}
              onSimulateSample={runSimulatedExtraction}
            />
            <DemoScenarioPicker
              scenarios={scenarios}
              selectedScenarioId={preset?.id ?? null}
              onSelect={(scenario) => void handleSelectScenario(scenario)}
              onClear={handleClearSelection}
            />
            <TranscriptEditor
              transcript={activeConsultation?.prescription.source_transcript ?? ''}
              sourceLanguage={activeConsultation?.prescription.source_language ?? 'Custom draft'}
              originalTranscript={preset?.transcript ?? ''}
              parsing={parsing}
              onChange={handleTranscriptChange}
              onReset={handleResetTranscript}
              onParse={() => void handleParseCurrent()}
            />
            {parseError && (
              <p className="text-xs font-medium text-[#DC5252]">{parseError}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E3E9E3]">
              <span className="text-xs text-[#74827B]">
                {activeConsultation?.prescription.medications.length ?? 0} medicines structured in draft
              </span>
              <button
                type="button"
                onClick={handleContinueToReview}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#0D9488] hover:bg-[#0B7F75] text-white px-5 py-3 text-sm font-semibold shadow-md transition-all cursor-pointer"
              >
                <span>Continue to Review</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <aside className="space-y-5">
          <div className="rounded-2xl bg-[#123B36] p-6 text-white shadow-[0_1px_2px_rgba(18,59,54,0.04)] space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#E5F2EE]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0D9488]" />
                CLINICAL SAFEGUARD
              </span>
              <span className="text-[10px] text-[#98A49D]">Draft by Default</span>
            </div>

            <h2 className="text-lg font-bold text-white">Safety comes first.</h2>
            <p className="text-xs text-[#E9F0EB]/80 leading-relaxed">
              Every prescription stays a draft until a clinician approves it. No unverified speech recognition reaches the patient.
            </p>

            <ol className="space-y-3 pt-3 border-t border-white/10">
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#174943] text-xs text-[#E5F2EE]">
                  <ClipboardList className="h-3 w-3" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-white">01 — Draft by default</p>
                  <p className="text-[11px] text-[#E9F0EB]/70">Notes remain internal drafts.</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#174943] text-xs text-[#E5F2EE]">
                  <UserCheck className="h-3 w-3" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-white">02 — Human sign-off</p>
                  <p className="text-[11px] text-[#E9F0EB]/70">Clinician verifies doses &amp; food relation.</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#174943] text-xs text-[#E5F2EE]">
                  <FileCheck2 className="h-3 w-3" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-white">03 — Verified patient output</p>
                  <p className="text-[11px] text-[#E9F0EB]/70">Delivery unlocks after explicit sign-off.</p>
                </div>
              </li>
            </ol>
          </div>

          <div className="rounded-2xl border border-[#E3E9E3] bg-white p-5 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#74827B]">
              Current Consultation
            </h2>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#74827B]">
                <span>ID</span>
                <span className="font-mono text-[#123B36] font-medium">
                  {activeConsultation?.id ?? '—'}
                </span>
              </div>
              <div className="flex justify-between text-[#74827B]">
                <span>Patient</span>
                <span className="font-medium text-[#123B36]">
                  {activeConsultation?.prescription.patient_name ?? '—'}
                </span>
              </div>
              <div className="flex justify-between text-[#74827B]">
                <span>Language</span>
                <span className="font-medium text-[#123B36]">
                  {activeConsultation?.language ?? 'Custom'}
                </span>
              </div>
              <div className="flex justify-between text-[#74827B]">
                <span>Status</span>
                <span className="font-semibold text-[#D99A3D]">
                  {activeConsultation?.status ?? 'DRAFT'}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
