import { AlertTriangle, Moon, Sun, Sunrise, Utensils } from 'lucide-react';
import { getEmergencyText, getMedicationInstructionText, getTranslation, sosInstruction } from '../../data/demoTranslations';
import type { Medication, PrescriptionStatus, SupportedLanguage } from '../../types/prescription';

interface VisualDosingCardProps {
  medications: Medication[];
  language: SupportedLanguage;
  prescriptionId?: string;
  status?: PrescriptionStatus;
  redFlags?: string[];
  localizedEmergency?: string | null;
  generalInstructions?: string[];
}

export function VisualDosingCard({
  medications,
  language,
  prescriptionId,
  status = 'DRAFT',
  redFlags = [],
  localizedEmergency,
  generalInstructions = [],
}: VisualDosingCardProps) {
  const t = getTranslation(language);
  const emergencyText = getEmergencyText(language);
  const isVerified = status === 'VERIFIED';
  const daily = medications.filter((med) => !med.as_needed);
  const sos = medications.filter((med) => med.as_needed);

  return (
    <div className="rounded-2xl border border-[#E3E9E3] bg-white p-5 sm:p-6 space-y-4 print-container shadow-[0_1px_2px_rgba(18,59,54,0.04)]">
      {/* Handout Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#E3E9E3]">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-sm sm:text-base font-bold text-[#123B36]">
              DawaVaani · Patient Visual Dosing Card
            </h2>
            <span
              className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                isVerified
                  ? 'bg-[#21845A]/15 text-[#21845A]'
                  : 'bg-[#D99A3D]/15 text-[#9A6719]'
              }`}
            >
              {isVerified ? 'DEMO VERIFIED — LOCAL PREVIEW ONLY' : 'PREVIEW ONLY · UNVERIFIED'}
            </span>
          </div>
          <p className="text-xs text-[#74827B] mt-0.5">
            SYNTHETIC DEMO DATA — NOT FOR CLINICAL USE
            {prescriptionId ? ` • ID: ${prescriptionId}` : ''}
          </p>
        </div>

        <span className="font-indic text-[11px] font-bold uppercase tracking-wider text-[#0D9488] bg-[#E5F2EE] px-2.5 py-1 rounded-md">
          {t.instructionsLabel}
        </span>
      </div>

      {/* Medicine Rows */}
      <div className="space-y-3">
        {daily.length > 0 && (
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#123B36]">Daily Medicines</h3>
        )}
        {daily.map((med, idx) => {
          const instructionText = med.localized_instruction || getMedicationInstructionText(med, language);

          return (
            <div
              key={med.id || idx}
              className="rounded-xl border border-[#E3E9E3] bg-[#F7F7F2]/50 p-4 space-y-3 dosing-card-print"
            >
              {/* Medicine header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#123B36] text-[11px] font-bold text-white">
                    {idx + 1}
                  </span>
                  <span className="font-bold text-sm sm:text-base text-[#123B36]">
                    {med.drug_name || 'Unnamed medicine'}
                  </span>
                  {med.strength && (
                    <span className="rounded-md bg-white border border-[#E3E9E3] px-2 py-0.5 text-xs font-semibold text-[#0D9488]">
                      {med.strength}
                    </span>
                  )}
                  {med.form && (
                    <span className="text-[11px] text-[#74827B]">({med.form})</span>
                  )}
                </div>

                <div className="text-xs text-[#74827B] font-medium flex items-center gap-3">
                  <span>
                    {med.dose_per_intake
                      ? `${t.tablets(med.dose_per_intake)} per intake`
                      : 'Dose unspecified'}
                  </span>
                  <span>
                    • {med.duration_days ? t.duration(med.duration_days) : 'Duration unspecified'}
                  </span>
                </div>
              </div>

              {med.as_needed ? (
                <div className="rounded-xl border border-[#D99A3D] bg-[#D99A3D]/10 px-3 py-3 text-center">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A6719]">AS NEEDED (SOS)</p>
                  <p className="mt-1 font-indic text-sm font-semibold text-[#123B36]">
                    {sosInstruction(med.as_needed_reason, language)}
                  </p>
                </div>
              ) : (
              <div className="grid grid-cols-3 gap-2">
                {/* Morning */}
                <div
                  className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-center ${
                    med.schedule.morning
                      ? 'border-[#0D9488] bg-white text-[#123B36] font-bold shadow-xs'
                      : 'border-dashed border-[#E3E9E3] bg-transparent text-[#98A49D] opacity-55'
                  }`}
                >
                  <Sunrise
                    className={`h-4 w-4 shrink-0 ${
                      med.schedule.morning ? 'text-[#0D9488]' : 'text-[#98A49D]'
                    }`}
                  />
                  <div className="text-left min-w-0">
                    <p className="font-indic text-xs truncate">{t.times.morning}</p>
                    <p className="text-[10px] text-[#74827B]">
                      {med.schedule.morning
                        ? `${med.dose_per_intake ?? 1} dose`
                        : '—'}
                    </p>
                  </div>
                </div>

                {/* Afternoon */}
                <div
                  className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-center ${
                    med.schedule.afternoon
                      ? 'border-[#0D9488] bg-white text-[#123B36] font-bold shadow-xs'
                      : 'border-dashed border-[#E3E9E3] bg-transparent text-[#98A49D] opacity-55'
                  }`}
                >
                  <Sun
                    className={`h-4 w-4 shrink-0 ${
                      med.schedule.afternoon ? 'text-[#0D9488]' : 'text-[#98A49D]'
                    }`}
                  />
                  <div className="text-left min-w-0">
                    <p className="font-indic text-xs truncate">{t.times.afternoon}</p>
                    <p className="text-[10px] text-[#74827B]">
                      {med.schedule.afternoon
                        ? `${med.dose_per_intake ?? 1} dose`
                        : '—'}
                    </p>
                  </div>
                </div>

                {/* Night */}
                <div
                  className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-center ${
                    med.schedule.night
                      ? 'border-[#0D9488] bg-white text-[#123B36] font-bold shadow-xs'
                      : 'border-dashed border-[#E3E9E3] bg-transparent text-[#98A49D] opacity-55'
                  }`}
                >
                  <Moon
                    className={`h-4 w-4 shrink-0 ${
                      med.schedule.night ? 'text-[#0D9488]' : 'text-[#98A49D]'
                    }`}
                  />
                  <div className="text-left min-w-0">
                    <p className="font-indic text-xs truncate">{t.times.night}</p>
                    <p className="text-[10px] text-[#74827B]">
                      {med.schedule.night
                        ? `${med.dose_per_intake ?? 1} dose`
                        : '—'}
                    </p>
                  </div>
                </div>
              </div>
              )}

              {/* Meal Relation & Vernacular Instruction */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#E3E9E3]/70 text-xs">
                {med.meal_relation !== 'UNKNOWN' ? (
                  <div className="flex items-center gap-1.5 font-medium text-[#123B36]">
                    <Utensils className="h-3.5 w-3.5 text-[#0D9488] shrink-0" />
                    <span className="font-indic">{t.mealRelation[med.meal_relation]}</span>
                  </div>
                ) : (
                  <span className="text-[11px] text-[#9A6719]">Meal timing unspecified</span>
                )}
                <p className="font-indic text-xs text-[#0D9488] font-semibold">
                  {instructionText}
                </p>
              </div>
            </div>
          );
        })}
        {sos.length > 0 && (
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#0B7F75] pt-1">
            Only When Needed (SOS)
          </h3>
        )}
        {sos.map((med, idx) => (
          <div
            key={med.id || idx}
            className="rounded-xl border border-[#0D9488]/40 bg-[#E5F2EE]/60 p-4 space-y-2 dosing-card-print"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-sm text-[#123B36]">{med.drug_name || 'Unnamed medicine'}</span>
              {med.strength && (
                <span className="rounded-md bg-white border border-[#E3E9E3] px-2 py-0.5 text-xs font-semibold text-[#0D9488]">
                  {med.strength}
                </span>
              )}
              <span className="rounded-full bg-[#D99A3D]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#9A6719]">
                Only when needed
              </span>
            </div>
            <p className="font-indic text-sm font-semibold text-[#123B36]">
              {sosInstruction(med.as_needed_reason, language)}
            </p>
            {med.meal_relation !== 'UNKNOWN' && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#123B36]">
                <Utensils className="h-3.5 w-3.5 text-[#0D9488]" />
                <span className="font-indic">{t.mealRelation[med.meal_relation]}</span>
              </p>
            )}
          </div>
        ))}
      </div>

      {generalInstructions.length > 0 && (
        <div className="rounded-xl border border-[#E3E9E3] bg-[#F7F7F2] p-4 space-y-2 dosing-card-print">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#123B36]">General Instructions</h3>
          <ul className="space-y-1 text-sm text-[#123B36]">
            {generalInstructions.map((item) => (
              <li key={item} className="font-indic">• {item}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Printable Emergency & Red-Flag Section */}
      <div className="rounded-xl border-2 border-[#DC5252]/40 bg-[#DC5252]/10 p-4 space-y-2 dosing-card-print">
        <div className="flex items-center gap-1.5 text-[#DC5252]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <h3 className="font-indic text-xs font-bold uppercase tracking-wider">
            {t.emergencyLabel} / {t.warningsLabel}
          </h3>
        </div>
        {redFlags.length > 0 && (
          <p className="text-xs font-medium text-[#DC5252]">
            Watch for: {redFlags.join(' • ')}
          </p>
        )}
        <p className="font-indic text-xs text-[#173B36] leading-relaxed">
          {localizedEmergency || emergencyText}
        </p>
      </div>
    </div>
  );
}
