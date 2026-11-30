import { AlertCircle, AlertTriangle, CheckCircle, Plus, ShieldAlert, X } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../../components/shared/StatusBadge';
import type { Medication, PrescriptionStatus } from '../../types/prescription';

interface SafetyWarningsProps {
  medications: Medication[];
  redFlags: string[];
  status: PrescriptionStatus;
  onUpdateRedFlags?: (nextFlags: string[]) => void;
}

export function getPrescriptionSafetyIssues(medications: Medication[]): {
  blockingErrors: string[];
  warnings: string[];
} {
  const blockingErrors: string[] = [];
  const warnings: string[] = [];

  if (medications.length === 0) {
    blockingErrors.push('At least one medication is required before approval.');
  }

  medications.forEach((m, idx) => {
    const label = m.drug_name.trim() || `Medicine #${idx + 1}`;
    if (!m.drug_name.trim()) {
      blockingErrors.push(`Medicine #${idx + 1}: Missing medicine name.`);
    }
    for (const field of m.missing_fields ?? []) {
      blockingErrors.push(`${label}: missing ${field}.`);
    }
    if (m.lasa_warning && !m.lasa_confirmed) {
      blockingErrors.push(`${label}: confirm the look-alike medicine.`);
    }
    if (m.meal_relation === 'UNKNOWN' && !m.as_needed) {
      warnings.push(`${label}: Unspecified meal timing.`);
    }
  });

  return { blockingErrors, warnings };
}

export function SafetyWarnings({
  medications,
  redFlags,
  status,
  onUpdateRedFlags,
}: SafetyWarningsProps) {
  const [newFlag, setNewFlag] = useState('');
  const { blockingErrors, warnings } = getPrescriptionSafetyIssues(medications);
  const totalIssues = blockingErrors.length + warnings.length;

  const handleAddFlag = () => {
    const trimmed = newFlag.trim();
    if (!trimmed || !onUpdateRedFlags) return;
    onUpdateRedFlags([...redFlags, trimmed]);
    setNewFlag('');
  };

  const handleRemoveFlag = (idx: number) => {
    if (!onUpdateRedFlags) return;
    onUpdateRedFlags(redFlags.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-4">
      {/* Medication Safety Checks */}
      <div className="rounded-2xl border border-[#E3E9E3] bg-white p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E3E9E3]">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#74827B]">
            Safety &amp; Completeness
          </h2>
          <StatusBadge
            variant={
              status === 'VERIFIED' ? 'success' : status === 'REVIEWING' ? 'warning' : 'neutral'
            }
            dot
          >
            {status === 'VERIFIED'
              ? 'DEMO VERIFIED'
              : status === 'REVIEWING'
              ? 'IN REVIEW'
              : 'DRAFT'}
          </StatusBadge>
        </div>

        {totalIssues === 0 ? (
          <div className="flex items-center gap-2 text-xs font-semibold text-[#21845A]">
            <CheckCircle className="h-4 w-4 shrink-0" />
            <span>All safety completeness checks pass.</span>
          </div>
        ) : (
          <div className="space-y-2">
            {blockingErrors.map((err, i) => (
              <div
                key={`err-${i}`}
                className="flex items-start gap-2 text-xs text-[#DC5252] font-medium"
              >
                <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                <span>{err}</span>
              </div>
            ))}
            {warnings.map((w, i) => (
              <div
                key={`warn-${i}`}
                className="flex items-start gap-2 text-xs text-[#9A6719]"
              >
                <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Red-Flag Alerts */}
      <div className="rounded-2xl border border-[#DC5252]/20 bg-[#DC5252]/5 p-5 space-y-3">
        <div className="flex items-center gap-2 text-[#DC5252]">
          <ShieldAlert className="h-4 w-4" />
          <h2 className="text-xs font-bold uppercase tracking-wider">
            Clinical Red Flags
          </h2>
        </div>
        <p className="text-xs text-[#74827B]">
          Patient will be advised to seek immediate medical attention if these symptoms occur:
        </p>

        {redFlags.length > 0 ? (
          <ul className="space-y-1.5 text-xs font-medium text-[#DC5252]">
            {redFlags.map((flag, i) => (
              <li
                key={i}
                className="flex items-center justify-between gap-2 rounded-lg bg-white/80 px-2.5 py-1.5 border border-[#DC5252]/15"
              >
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#DC5252]" />
                  <span>{flag}</span>
                </span>
                {onUpdateRedFlags && (
                  <button
                    type="button"
                    onClick={() => handleRemoveFlag(i)}
                    className="text-[#98A49D] hover:text-[#DC5252] cursor-pointer"
                    aria-label={`Remove red flag ${flag}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-[#98A49D]">No red flags listed.</p>
        )}

        {onUpdateRedFlags && (
          <div className="flex items-center gap-1.5 pt-1">
            <input
              type="text"
              value={newFlag}
              onChange={(e) => setNewFlag(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddFlag();
                }
              }}
              placeholder="Add red-flag warning..."
              className="flex-1 rounded-xl border border-[#E3E9E3] bg-white px-2.5 py-1.5 text-xs text-[#123B36] focus:border-[#0D9488] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddFlag}
              className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#DC5252] text-white hover:bg-[#b83f3f] cursor-pointer"
              aria-label="Add red flag"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
