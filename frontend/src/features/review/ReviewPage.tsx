import { ArrowLeft, ArrowRight, FileText, Loader2, Lock, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { WorkflowStepper } from '../../components/layout/WorkflowStepper';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { getMedicationInstructionText } from '../../data/demoTranslations';
import { useDemoStore } from '../../hooks/useDemoStore';
import { approvePrescription } from '../../services/dawavaaniApi';
import { applyGuideToPrescription, isSafetyLocked, lockReason, toApprovePayload } from '../../services/mapParsed';
import type { Medication } from '../../types/prescription';
import { ApprovalPanel } from './ApprovalPanel';
import { GeneralInstructionsCard } from './GeneralInstructionsCard';
import { ReturnWarningCard } from './ReturnWarningCard';
import { MedicationEditor } from './MedicationEditor';
import { getPrescriptionSafetyIssues, SafetyWarnings } from './SafetyWarnings';

export function ReviewPage() {
  const navigate = useNavigate();
  const { activeConsultation, state, updateMedications, updateWarnings, updateGeneral, applyGuide } = useDemoStore();
  const [approving, setApproving] = useState(false);
  const [approveError, setApproveError] = useState<string | null>(null);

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

  const handleUpdateMed = (updated: Medication) => {
    const list = prescription.medications.map((m) =>
      m.id === updated.id ? updated : m
    );
    updateMedications(activeConsultation.id, list);
  };

  const handleDeleteMed = (id: string) => {
    const list = prescription.medications.filter((m) => m.id !== id);
    updateMedications(activeConsultation.id, list);
  };

  const handleAddMed = () => {
    const newMed: Medication = {
      id: `med_custom_${Date.now()}`,
      drug_name: 'Sample New Medicine',
      strength: '500mg',
      form: 'Tablet',
      dose_per_intake: 1,
      schedule: { morning: true, afternoon: false, night: false },
      meal_relation: 'AFTER_FOOD',
      duration_days: 5,
      warnings: [],
      morning_qty: 1,
      afternoon_qty: 0,
      night_qty: 0,
      as_needed: false,
      confidence: 1,
      missing_fields: [],
      lasa_warning: null,
      lasa_confirmed: false,
    };
    updateMedications(activeConsultation.id, [...prescription.medications, newMed]);
  };

  const { blockingErrors } = getPrescriptionSafetyIssues(prescription.medications);
  const locked = isSafetyLocked(prescription.medications) || blockingErrors.length > 0;
  const reason = lockReason(prescription.medications) || blockingErrors[0] || null;

  const handleApproveAndDeliver = async () => {
    if (locked || approving) return;
    setApproving(true);
    setApproveError(null);
    try {
      const guide = await approvePrescription(toApprovePayload(prescription, state.selectedLanguage));
      applyGuide(activeConsultation.id, applyGuideToPrescription(prescription, guide));
      navigate('/deliver');
    } catch (error) {
      setApproveError(error instanceof Error ? error.message : 'Approval failed.');
    } finally {
      setApproving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Intro Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0D9488]">
              STAGE 02 — DOCTOR REVIEW
            </p>
            <StatusBadge variant="warning" dot>
              SYNTHETIC — NOT FOR CLINICAL USE
            </StatusBadge>
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#123B36]">
            Verify prescriptions &amp; dosages.
          </h1>
          <p className="mt-1 text-sm text-[#74827B]">
            Edit medicine names, forms, schedules, and meal relations before approving for patient delivery.
          </p>
        </div>

        {isApproved && (
          <button
            type="button"
            onClick={() => navigate('/deliver')}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-[#0D9488] hover:bg-[#0B7F75] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer shrink-0"
          >
            <span>Open Delivery Studio</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Stepper */}
      <WorkflowStepper
        activeStage="REVIEW"
        completedStages={['CAPTURE']}
        isApproved={isApproved}
      />

      {/* Two Column Split: Editor vs Warnings, Live Preview & Sign-off */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Source Transcript Context + Medication Editor */}
        <div className="lg:col-span-2 space-y-5">
          {/* Source Transcript Reference */}
          {prescription.source_transcript && (
            <div className="rounded-2xl border border-[#E3E9E3] bg-white p-4 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#74827B]">
                <span className="flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-[#0D9488]" />
                  <span>Source Transcript ({prescription.source_language})</span>
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/capture')}
                  className="text-[#0D9488] hover:underline cursor-pointer normal-case"
                >
                  Edit in Capture
                </button>
              </div>
              <p className="font-indic text-xs leading-relaxed text-[#74827B]">
                {prescription.source_transcript}
              </p>
              {prescription.corrections_applied && prescription.corrections_applied.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {prescription.corrections_applied.map((note) => (
                    <span
                      key={note}
                      className="rounded-full bg-[#E5F2EE] px-2.5 py-1 text-[11px] font-medium text-[#0D9488]"
                    >
                      {note}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <MedicationEditor
            medications={prescription.medications}
            onUpdateMedication={handleUpdateMed}
            onDeleteMedication={handleDeleteMed}
            onAddMedication={handleAddMed}
          />

          <GeneralInstructionsCard
            items={prescription.general_instructions ?? []}
            onChange={(next) => updateGeneral(activeConsultation.id, next)}
          />

          <ReturnWarningCard
            value={prescription.red_flag_symptom ?? prescription.red_flags.join('. ')}
            onChange={(next) => {
              const trimmed = next.trim();
              updateWarnings(
                activeConsultation.id,
                prescription.warnings,
                trimmed ? [trimmed] : [],
                trimmed || null
              );
            }}
          />

          {/* Navigation & Unified Sign-Off Bar */}
          <div className="space-y-2 pt-4 border-t border-[#E3E9E3]">
            {!isApproved && locked && reason && (
              <p className="text-xs font-medium text-[#9A6719] bg-[#D99A3D]/10 border border-[#D99A3D]/30 rounded-xl px-3 py-2">
                {reason}
              </p>
            )}
            {approveError && (
              <p className="text-xs font-medium text-[#DC5252] bg-[#DC5252]/10 border border-[#DC5252]/30 rounded-xl px-3 py-2">
                {approveError}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => navigate('/capture')}
                className="inline-flex items-center gap-2 rounded-2xl border border-[#E3E9E3] bg-white px-4 py-2.5 text-xs font-semibold text-[#74827B] hover:text-[#123B36] hover:bg-[#F7F7F2] transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Capture</span>
              </button>

              {isApproved ? (
                <button
                  type="button"
                  onClick={() => navigate('/deliver')}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#0D9488] hover:bg-[#0B7F75] text-white px-5 py-2.5 text-xs font-semibold shadow-md transition-all cursor-pointer"
                >
                  <span>Continue to Deliver</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={locked || approving}
                  onClick={() => void handleApproveAndDeliver()}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#123B36] hover:bg-[#174943] text-white px-5 py-2.5 text-xs font-semibold shadow-md transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {approving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : locked ? (
                    <Lock className="h-4 w-4" />
                  ) : (
                    <UserCheck className="h-4 w-4" />
                  )}
                  <span>{approving ? 'Generating patient guide…' : 'Approve & Generate → Deliver'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right 1 Col: Approval, Safety Warnings & Live Patient Guide Preview */}
        <aside className="space-y-5">
          <ApprovalPanel
            prescription={prescription}
            locked={locked}
            lockReason={reason}
            approving={approving}
            error={approveError}
            onApprove={() => void handleApproveAndDeliver()}
            onContinueToDeliver={() => navigate('/deliver')}
          />

          <SafetyWarnings
            medications={prescription.medications}
            redFlags={prescription.red_flags}
            status={prescription.status}
            onUpdateRedFlags={(nextFlags) =>
              updateWarnings(activeConsultation.id, prescription.warnings, nextFlags)
            }
          />

          {/* Live Patient Guide Preview */}
          <div className="rounded-2xl border border-[#E3E9E3] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E3E9E3]">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#74827B]">
                Live Patient Guide Preview
              </h2>
              {!isApproved ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#9A6719] bg-[#D99A3D]/10 px-2 py-0.5 rounded-md">
                  <Lock className="h-2.5 w-2.5" /> Preview only
                </span>
              ) : (
                <span className="text-[10px] font-semibold text-[#21845A] bg-[#21845A]/10 px-2 py-0.5 rounded-md">
                  Unlocked
                </span>
              )}
            </div>
            <div className="space-y-2">
              {prescription.medications.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl bg-[#F7F7F2] p-2.5 text-xs text-[#173B36] border border-[#E3E9E3]/70"
                >
                  {getMedicationInstructionText(m, 'en')}
                </div>
              ))}
              {prescription.medications.length === 0 && (
                <p className="text-xs text-[#98A49D]">
                  Add a medicine to preview patient instructions.
                </p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
