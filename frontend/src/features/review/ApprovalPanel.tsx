import { CheckCircle2, FileCheck2, Loader2, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { StatusBadge } from '../../components/shared/StatusBadge';
import type { Prescription } from '../../types/prescription';
import { getPrescriptionSafetyIssues } from './SafetyWarnings';

interface ApprovalPanelProps {
  prescription: Prescription;
  locked: boolean;
  lockReason: string | null;
  approving?: boolean;
  error?: string | null;
  onApprove: () => void;
  onContinueToDeliver: () => void;
}

export function ApprovalPanel({
  prescription,
  locked,
  lockReason,
  approving = false,
  error,
  onApprove,
  onContinueToDeliver,
}: ApprovalPanelProps) {
  const isApproved = prescription.status === 'VERIFIED';
  const { blockingErrors } = getPrescriptionSafetyIssues(prescription.medications);
  const blocked = locked || blockingErrors.length > 0;

  return (
    <div className="rounded-2xl border border-[#E3E9E3] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(18,59,54,0.04)]">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E3E9E3]">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#74827B]">
          Clinician Sign-off
        </span>
        <StatusBadge variant={isApproved ? 'success' : 'warning'} dot>
          {isApproved ? 'CLINICIAN APPROVED' : 'PENDING APPROVAL'}
        </StatusBadge>
      </div>

      {isApproved ? (
        <div className="space-y-3">
          <div className="rounded-xl border border-[#21845A]/20 bg-[#21845A]/5 p-4 space-y-2">
            <div className="flex items-center gap-2 text-[#21845A]">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span className="text-xs sm:text-sm font-bold">
                Approved for patient delivery
              </span>
            </div>
            <p className="text-xs text-[#74827B] leading-relaxed">
              Signed off by:{' '}
              <span className="font-semibold text-[#123B36]">
                {prescription.approval?.approved_by}
              </span>
            </p>
            <div className="space-y-1 text-[11px] text-[#98A49D] font-mono pt-2 border-t border-[#21845A]/15">
              <div className="flex items-center justify-between">
                <span>Prescription ID:</span>
                <span className="text-[#123B36] font-semibold">
                  {prescription.approval?.demo_hash}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Timestamp:</span>
                <span>
                  {prescription.approval?.approved_at
                    ? new Date(prescription.approval.approved_at).toLocaleTimeString()
                    : ''}
                </span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[#74827B] leading-relaxed">
            Patient card and spoken guide are ready. This is a clinic aid, not a legal prescription record.
          </p>

          <button
            type="button"
            onClick={onContinueToDeliver}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#0D9488] hover:bg-[#0B7F75] text-white py-3 text-sm font-semibold shadow-md transition-all cursor-pointer"
          >
            <FileCheck2 className="h-4 w-4" />
            <span>Continue to Deliver</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-[#74827B] leading-relaxed">
            Fill every flagged field and confirm look-alike medicines. Approval stays locked until the safety gate is clear.
          </p>

          {blocked && (
            <div className="rounded-xl border border-[#D99A3D]/40 bg-[#D99A3D]/10 p-3 text-xs text-[#9A6719] space-y-1">
              <p className="font-semibold">{lockReason || blockingErrors[0]}</p>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-[#DC5252]/30 bg-[#DC5252]/10 p-3 text-xs text-[#DC5252] font-medium">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={onApprove}
            disabled={blocked || approving}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#123B36] hover:bg-[#174943] text-white py-3 text-sm font-semibold shadow-md transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            {approving ? <Loader2 className="h-4 w-4 animate-spin" /> : blocked ? <Lock className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
            <span>{approving ? 'Generating patient guide…' : 'Approve & Generate → Deliver'}</span>
          </button>

          <div className="flex items-center gap-2 text-[11px] text-[#98A49D]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#0D9488] shrink-0" />
            <span>Nothing is spoken to the patient until this sign-off.</span>
          </div>
        </div>
      )}
    </div>
  );
}
