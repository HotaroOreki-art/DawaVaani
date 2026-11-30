import { AlertTriangle, ArrowLeft, CheckCircle2, Lock, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { WorkflowStepper } from '../../components/layout/WorkflowStepper';
import { StatusBadge } from '../../components/shared/StatusBadge';
import {
  getAllInstructionText,
  getEmergencyText,
  getMedicationInstructionText,
} from '../../data/demoTranslations';
import { useDemoStore } from '../../hooks/useDemoStore';
import { approvePrescription } from '../../services/dawavaaniApi';
import { applyGuideToPrescription, toApprovePayload } from '../../services/mapParsed';
import { buildPatientUrls } from '../../services/shareCard';
import type { SupportedLanguage } from '../../types/prescription';
import { DistributionDrawer } from './DistributionDrawer';
import { LanguageSelector } from './LanguageSelector';
import { QRPreview } from './QRPreview';
import { VernacularPlayer } from './VernacularPlayer';
import { VisualDosingCard } from './VisualDosingCard';

export function DeliveryPage() {
  const navigate = useNavigate();
  const { activeConsultation, state, setLanguage, applyGuide } = useDemoStore();
  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  if (!activeConsultation) {
    return (
      <div className="mx-auto max-w-[1280px] p-8 text-center space-y-4">
        <p className="text-sm text-[#74827B]">No consultation currently active.</p>
        <button
          onClick={() => navigate('/capture')}
          className="rounded-2xl bg-[#0D9488] px-4 py-2 text-sm text-white font-semibold cursor-pointer"
        >
          Go to Voice Capture
        </button>
      </div>
    );
  }

  const { prescription } = activeConsultation;
  const isApproved = prescription.status === 'VERIFIED';
  const lang = state.selectedLanguage;

  const instructionLines =
    prescription.guide_lines && prescription.target_language === lang
      ? prescription.guide_lines
      : prescription.medications.map((m) => m.localized_instruction || getMedicationInstructionText(m, lang));
  const emergencyText = prescription.red_flag_text && prescription.target_language === lang
    ? prescription.red_flag_text
    : getEmergencyText(lang);
  const spokenText = prescription.patient_script_local && prescription.target_language === lang
    ? prescription.patient_script_local
    : `${getAllInstructionText(prescription.medications, lang)} ${emergencyText}`;
  const audioUrl = prescription.target_language === lang ? prescription.audio_url ?? null : null;
  const rxId = prescription.approval?.demo_hash || activeConsultation.id;
  const generalLines =
    prescription.target_language === lang &&
    prescription.localized_general_instructions &&
    prescription.localized_general_instructions.length > 0
      ? prescription.localized_general_instructions
      : prescription.general_instructions ?? [];
  const shareUrls = isApproved
    ? buildPatientUrls(prescription, lang, rxId, state.health?.public_patient_url)
    : null;

  const handleLanguage = async (next: SupportedLanguage) => {
    setLanguage(next);
    if (prescription.status !== 'VERIFIED') return;
    setSwitching(true);
    setSwitchError(null);
    try {
      const guide = await approvePrescription(toApprovePayload(prescription, next));
      applyGuide(activeConsultation.id, applyGuideToPrescription(prescription, guide));
    } catch (error) {
      setSwitchError(error instanceof Error ? error.message : 'Could not rebuild this language.');
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Approval Status Banner */}
      {!isApproved ? (
        <div className="rounded-2xl border border-[#D99A3D]/40 bg-[#D99A3D]/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-[#9A6719] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-[#9A6719]">
                PREVIEW ONLY — NOT YET CLINICIAN APPROVED
              </p>
              <p className="text-xs text-[#74827B] mt-0.5 leading-relaxed">
                You are inspecting the unapproved output in preview mode. Shareable patient records unlock only after Stage 02 approval.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/review')}
            className="rounded-xl bg-[#123B36] hover:bg-[#174943] text-white px-4 py-2 text-xs font-semibold whitespace-nowrap shadow-xs cursor-pointer shrink-0"
          >
            Return to review to approve
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#21845A]/30 bg-[#21845A]/10 p-4 flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2.5 text-[#21845A]">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span className="text-sm font-bold">
              CLINICIAN APPROVED
            </span>
          </div>
          <span className="text-[11px] font-mono text-[#74827B]">
            Prescription {prescription.approval?.demo_hash}
          </span>
        </div>
      )}

      {/* Intro Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 no-print">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0D9488]">
            STAGE 03 — PATIENT DELIVERY STUDIO
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#123B36]">
            Multilingual instructions &amp; dosing cards.
          </h1>
          <p className="mt-1 text-sm text-[#74827B]">
            Visual morning/afternoon/night dosing cards and spoken vernacular guidance for patients and caregivers.
          </p>
        </div>

        <StatusBadge variant="warning" dot>
          SYNTHETIC — NOT FOR CLINICAL USE
        </StatusBadge>
      </div>

      {/* Stepper */}
      <div className="no-print">
        <WorkflowStepper
          activeStage="DELIVER"
          completedStages={['CAPTURE', 'REVIEW']}
          isApproved={isApproved}
        />
      </div>

      {/* Language Selector */}
      <div className="no-print">
        <LanguageSelector selectedLanguage={lang} onSelect={(next) => void handleLanguage(next)} />
        {switching && <p className="text-xs text-[#74827B]">Rebuilding the patient card and audio…</p>}
        {switchError && <p className="text-xs font-medium text-[#DC5252]">{switchError}</p>}
      </div>

      {/* Two Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Visual Dosing Card & Distribution */}
        <div className="lg:col-span-2 space-y-6">
          <div id="printable-rx-slip" className="space-y-6">
            <VisualDosingCard
              medications={prescription.medications}
              language={lang}
              prescriptionId={rxId}
              status={prescription.status}
              redFlags={prescription.red_flags}
              localizedEmergency={prescription.target_language === lang ? prescription.red_flag_text : null}
              generalInstructions={generalLines}
            />
            {isApproved && shareUrls ? (
              <QRPreview
                prescriptionId={rxId}
                phoneUrl={shareUrls.phoneUrl}
                localUrl={shareUrls.localUrl}
                phoneHost={shareUrls.phoneHost}
                usesPublicHost={shareUrls.usesPublicHost}
              />
            ) : (
              <div className="rounded-2xl border border-[#D99A3D]/40 bg-[#D99A3D]/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
                <div className="flex items-start gap-3">
                  <Lock className="h-5 w-5 text-[#9A6719] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-[#9A6719]">QR Code &amp; Patient Sharing Locked</p>
                    <p className="text-xs text-[#74827B] mt-0.5">
                      Approve &amp; Generate in Stage 02 first to create a scannable phone QR, translated card, and neural MP3 audio.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/review')}
                  className="rounded-xl bg-[#123B36] hover:bg-[#174943] text-white px-4 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0"
                >
                  Approve in Stage 02 →
                </button>
              </div>
            )}
          </div>

          {/* Distribution actions */}
          {isApproved && shareUrls && (
            <DistributionDrawer prescription={prescription} language={lang} shareUrl={shareUrls.phoneUrl} />
          )}

          {/* Stage Navigation Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E3E9E3] no-print">
            <button
              type="button"
              onClick={() => navigate('/review')}
              className="inline-flex items-center gap-2 rounded-2xl border border-[#E3E9E3] bg-white px-4 py-2.5 text-xs font-semibold text-[#74827B] hover:text-[#123B36] hover:bg-[#F7F7F2] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Doctor Review</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#123B36] hover:bg-[#174943] text-white px-5 py-2.5 text-xs font-semibold shadow-md transition-all cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Return to Overview</span>
            </button>
          </div>
        </div>

        {/* Right 1 Col: Audio & QR */}
        <aside className="space-y-6 no-print">
          <VernacularPlayer
            textToSpeak={spokenText}
            instructionLines={instructionLines}
            language={lang}
            audioUrl={audioUrl}
          />
        </aside>
      </div>
    </div>
  );
}
