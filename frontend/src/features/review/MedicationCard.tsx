import { AlertCircle, Minus, Plus, Trash2, Utensils } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { searchDrugs, type DrugSearchHit } from '../../services/dawavaaniApi';
import type { MealRelation, Medication } from '../../types/prescription';
import { ScheduleEditor } from './ScheduleEditor';

interface MedicationCardProps {
  medication: Medication;
  index: number;
  onUpdate: (updated: Medication) => void;
  onDelete: (id: string) => void;
}

const FORM_OPTIONS = [
  'Tablet',
  'Capsule',
  'Syrup',
  'Drops',
  'Injection',
  'Inhaler',
  'Ointment',
];

const MEAL_OPTIONS: { val: MealRelation; label: string }[] = [
  { val: 'AFTER_FOOD', label: 'After Food (Khane ke baad)' },
  { val: 'BEFORE_FOOD', label: 'Before Food (Khane se pehle)' },
  { val: 'EMPTY_STOMACH', label: 'Empty Stomach (Khali pet)' },
  { val: 'IRRESPECTIVE_OF_FOOD', label: 'Irrespective of Food (Anytime)' },
  { val: 'UNKNOWN', label: 'Unspecified' },
];

export function MedicationCard({
  medication,
  index,
  onUpdate,
  onDelete,
}: MedicationCardProps) {
  const isScheduleEmpty =
    !medication.schedule.morning &&
    !medication.schedule.afternoon &&
    !medication.schedule.night;

  const hasMissingName = !medication.drug_name.trim();
  const [drugOptions, setDrugOptions] = useState<DrugSearchHit[]>([]);
  const [drugMenuOpen, setDrugMenuOpen] = useState(false);
  const blurTimer = useRef<number | null>(null);
  const nameInput = useRef<HTMLInputElement | null>(null);
  const ideas =
    medication.verified_in_indian_db === false
      ? medication.suggestions && medication.suggestions.length > 0
        ? medication.suggestions
        : medication.suggested_match && !medication.suggestion_confirmed
          ? [medication.suggested_match]
          : []
      : [];

  useEffect(() => {
    const query = medication.drug_name.trim();
    if (query.length < 2) {
      setDrugOptions([]);
      return;
    }
    const handle = window.setTimeout(() => {
      void searchDrugs(query).then((rows) => {
        setDrugOptions(rows);
        if (document.activeElement === nameInput.current) setDrugMenuOpen(true);
      });
    }, 150);
    return () => window.clearTimeout(handle);
  }, [medication.drug_name]);

  const acceptDrug = (name: string, composition?: string | null) => {
    onUpdate({
      ...medication,
      drug_name: name,
      generic_composition: composition || name,
      verified_in_indian_db: true,
      suggestion_confirmed: true,
      suggestions: [],
      suggested_match: null,
      confidence: 1,
    });
    setDrugMenuOpen(false);
  };
  const hasMissingStrength = !medication.strength?.trim();
  const hasMissingDose = !medication.dose_per_intake || medication.dose_per_intake <= 0;
  const hasMissingDuration = medication.missing_fields?.includes('duration_days') ?? false;
  const needsAttention =
    (medication.missing_fields?.length ?? 0) > 0 || (!!medication.lasa_warning && !medication.lasa_confirmed);

  return (
    <div
      className={`rounded-2xl border p-5 space-y-4 shadow-[0_1px_2px_rgba(18,59,54,0.04)] hover:shadow-md transition-shadow ${
        needsAttention ? 'border-[#D99A3D] bg-[#D99A3D]/5' : 'border-[#E3E9E3] bg-white'
      }`}
    >
      {/* Card Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[#E3E9E3]">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#123B36] text-[11px] font-bold text-white">
            {index + 1}
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#74827B]">
            Medication {index + 1}
          </span>
          <span className="text-[10px] font-medium text-[#98A49D]">
            {medication.form || 'Form unspecified'}
          </span>
          {medication.as_needed && (
            <span className="rounded-md bg-[#D99A3D]/15 px-2 py-0.5 text-[10px] font-bold text-[#9A6719]">
              SOS · {medication.as_needed_reason || 'as needed'}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onDelete(medication.id)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#DC5252] hover:bg-[#DC5252]/10 transition-colors cursor-pointer"
          title="Remove medication"
          aria-label={`Remove medication ${index + 1}`}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-[#E3E9E3] bg-[#F7F7F2] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs font-semibold text-[#123B36]">Only When Needed (SOS)</span>
        <button
          type="button"
          role="switch"
          aria-checked={!!medication.as_needed}
          onClick={() =>
            onUpdate({
              ...medication,
              as_needed: !medication.as_needed,
              meal_relation:
                !medication.as_needed && medication.meal_relation === 'UNKNOWN'
                  ? 'IRRESPECTIVE_OF_FOOD'
                  : medication.meal_relation,
            })
          }
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
            medication.as_needed ? 'bg-[#0D9488]' : 'bg-[#CFD9CF]'
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
              medication.as_needed ? 'translate-x-5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>
      {medication.as_needed && (
        <div className="space-y-1">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[#74827B]">
            When to take
          </label>
          <input
            type="text"
            value={medication.as_needed_reason ?? ''}
            onChange={(e) =>
              onUpdate({
                ...medication,
                as_needed: true,
                as_needed_reason: e.target.value,
              })
            }
            placeholder="Condition (e.g., Only when fever comes)"
            className="w-full rounded-xl border border-[#E3E9E3] bg-white p-2.5 text-sm text-[#123B36] focus:border-[#0D9488] focus:outline-none"
          />
        </div>
      )}

      {/* Drug Name, Strength & Form */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="sm:col-span-2 space-y-1">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[#74827B]">
            Medicine Name
          </label>
          <div className="relative">
            <input
              ref={nameInput}
              type="text"
              role="combobox"
              aria-expanded={drugMenuOpen}
              aria-autocomplete="list"
              value={medication.drug_name}
              onFocus={() => {
                if (blurTimer.current) window.clearTimeout(blurTimer.current);
                setDrugMenuOpen(true);
              }}
              onBlur={() => {
                blurTimer.current = window.setTimeout(() => setDrugMenuOpen(false), 150);
              }}
              onChange={(e) =>
                onUpdate({
                  ...medication,
                  drug_name: e.target.value,
                  verified_in_indian_db: false,
                  suggestion_confirmed: false,
                  confidence: 0.5,
                })
              }
              placeholder="e.g. Sample Amoxiclav"
              className={`w-full rounded-xl border p-2.5 text-sm font-semibold text-[#123B36] focus:outline-none focus:ring-1 ${
                hasMissingName
                  ? 'border-[#DC5252] bg-[#DC5252]/5 focus:ring-[#DC5252]'
                  : 'border-[#E3E9E3] bg-white focus:border-[#0D9488] focus:ring-[#0D9488]'
              }`}
            />
            {drugMenuOpen && drugOptions.length > 0 && (
              <ul
                role="listbox"
                className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-[#E3E9E3] bg-white shadow-md"
              >
                {drugOptions.map((option) => (
                  <li key={`${option.name}-${option.generic_composition}`}>
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => acceptDrug(option.name, option.generic_composition)}
                      className="block w-full px-3 py-2 text-left hover:bg-[#E5F2EE] cursor-pointer"
                    >
                      <span className="block text-sm font-semibold text-[#123B36]">{option.name}</span>
                      <span className="block text-[11px] text-[#74827B]">
                        {option.generic_composition}
                        {option.default_strength ? ` · ${option.default_strength}` : ''}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {medication.verified_in_indian_db === true && (
            <p className="text-[11px] font-medium text-[#21845A]">
              Verified · {medication.generic_composition || medication.drug_name}
            </p>
          )}
          {medication.verified_in_indian_db === false && (
            <p className="text-[11px] font-medium text-[#9A6719]">Unverified drug name — confirm spelling</p>
          )}
          {ideas.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-semibold text-[#9A6719]">Did you mean:</span>
              {ideas.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() =>
                    acceptDrug(
                      idea,
                      idea === medication.suggested_match ? medication.suggested_composition : idea
                    )
                  }
                  className="rounded-full border border-[#D99A3D] bg-[#D99A3D]/10 px-2.5 py-1 text-[11px] font-semibold text-[#9A6719] cursor-pointer"
                >
                  {idea}
                </button>
              ))}
            </div>
          )}
          {medication.suggested_match && !medication.suggestion_confirmed && ideas.length === 0 && (
            <button
              type="button"
              onClick={() =>
                onUpdate({
                  ...medication,
                  drug_name: medication.suggested_match || medication.drug_name,
                  generic_composition: medication.suggested_composition || medication.generic_composition,
                  verified_in_indian_db: true,
                  suggestion_confirmed: true,
                  confidence: 1,
                })
              }
              className="rounded-xl bg-[#9A6719] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              Replace with {medication.suggested_match}
            </button>
          )}
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[#74827B]">
            Strength
          </label>
          <input
            type="text"
            value={medication.strength ?? ''}
            onChange={(e) =>
              onUpdate({
                ...medication,
                strength: e.target.value === '' ? null : e.target.value,
              })
            }
            placeholder="e.g. 625mg"
            className={`w-full rounded-xl border p-2.5 text-sm font-medium text-[#123B36] focus:outline-none focus:ring-1 ${
              hasMissingStrength
                ? 'border-[#D99A3D] bg-[#D99A3D]/5 focus:ring-[#D99A3D]'
                : 'border-[#E3E9E3] bg-white focus:border-[#0D9488] focus:ring-[#0D9488]'
            }`}
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[#74827B]">
            Form
          </label>
          <select
            value={medication.form ?? ''}
            onChange={(e) =>
              onUpdate({
                ...medication,
                form: e.target.value === '' ? null : e.target.value,
              })
            }
            className="w-full rounded-xl border border-[#E3E9E3] bg-white p-2.5 text-sm font-medium text-[#123B36] focus:border-[#0D9488] focus:outline-none"
          >
            <option value="">Unspecified</option>
            {FORM_OPTIONS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Dose & Duration Steppers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Dose Stepper */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[#74827B]">
            Quantity Per Intake
          </label>
          <div
            className={`flex items-center gap-2 rounded-xl border p-1.5 ${
              hasMissingDose
                ? 'border-[#D99A3D] bg-[#D99A3D]/5'
                : 'border-[#E3E9E3] bg-white'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                const cur = medication.dose_per_intake ?? 0;
                onUpdate({
                  ...medication,
                  dose_per_intake: cur <= 1 ? null : cur - 1,
                });
              }}
              aria-label="Decrease dose per intake"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F7F7F2] text-[#123B36] hover:bg-[#E9F0EB] cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="flex-1 text-center text-sm font-bold text-[#123B36]">
              {medication.dose_per_intake
                ? `${medication.dose_per_intake} ${(medication.form ?? 'unit').toLowerCase()}(s)`
                : 'Unspecified'}
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdate({
                  ...medication,
                  dose_per_intake: (medication.dose_per_intake ?? 0) + 1,
                })
              }
              aria-label="Increase dose per intake"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F7F7F2] text-[#123B36] hover:bg-[#E9F0EB] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Duration Stepper */}
        {!medication.as_needed && <div className="space-y-1">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[#74827B]">
            Duration (Days)
          </label>
          <div
            className={`flex items-center gap-2 rounded-xl border p-1.5 ${
              hasMissingDuration
                ? 'border-[#D99A3D] bg-[#D99A3D]/5'
                : 'border-[#E3E9E3] bg-white'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                const cur = medication.duration_days ?? 0;
                onUpdate({
                  ...medication,
                  duration_days: cur <= 1 ? null : cur - 1,
                });
              }}
              aria-label="Decrease duration in days"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F7F7F2] text-[#123B36] hover:bg-[#E9F0EB] cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="flex-1 text-center text-sm font-bold text-[#123B36]">
              {medication.duration_days
                ? `${medication.duration_days} day(s)`
                : 'Unspecified'}
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdate({
                  ...medication,
                  duration_days: (medication.duration_days ?? 0) + 1,
                })
              }
              aria-label="Increase duration in days"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F7F7F2] text-[#123B36] hover:bg-[#E9F0EB] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>}
      </div>

      {/* Schedule Editor */}
      {!medication.as_needed && (
      <ScheduleEditor
        schedule={medication.schedule}
        onChange={(sch) =>
          onUpdate({
            ...medication,
            schedule: sch,
            morning_qty: sch.morning ? medication.morning_qty || 1 : 0,
            afternoon_qty: sch.afternoon ? medication.afternoon_qty || 1 : 0,
            night_qty: sch.night ? medication.night_qty || 1 : 0,
          })
        }
      />
      )}

      {/* Meal Relation Selector */}
      <div className="space-y-1">
        <label className="text-[11px] font-semibold uppercase tracking-wider text-[#74827B] flex items-center gap-1.5">
          <Utensils className="h-3 w-3" />
          <span>Meal Relation</span>
        </label>
        <select
          value={medication.meal_relation}
          onChange={(e) =>
            onUpdate({ ...medication, meal_relation: e.target.value as MealRelation })
          }
          className="w-full rounded-xl border border-[#E3E9E3] bg-white p-2.5 text-xs font-semibold text-[#123B36] focus:border-[#0D9488] focus:outline-none"
        >
          {MEAL_OPTIONS.map((opt) => (
            <option key={opt.val} value={opt.val}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Inline Warnings for Medication */}
      {medication.lasa_warning && (
        <div className="rounded-xl border border-[#D99A3D]/40 bg-[#D99A3D]/10 p-3 space-y-2">
          <p className="text-xs font-semibold text-[#9A6719]">{medication.lasa_warning}</p>
          {medication.lasa_confirmed ? (
            <p className="text-[11px] font-semibold text-[#21845A]">Look-alike medicine confirmed by the clinician.</p>
          ) : (
            <button
              type="button"
              onClick={() => onUpdate({ ...medication, lasa_confirmed: true })}
              className="rounded-xl bg-[#9A6719] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              Confirm this medicine
            </button>
          )}
        </div>
      )}

      {medication.missing_fields?.includes('name') && (
        <button
          type="button"
          onClick={() => onUpdate({ ...medication, confidence: 1 })}
          className="rounded-xl border border-[#D99A3D] bg-white px-3 py-1.5 text-xs font-semibold text-[#9A6719] cursor-pointer"
        >
          Confirm medicine name
        </button>
      )}

      {(hasMissingName ||
        (isScheduleEmpty && !medication.as_needed) ||
        hasMissingStrength ||
        hasMissingDose ||
        hasMissingDuration) && (
        <div className="flex items-start gap-2 p-2.5 rounded-xl bg-[#D99A3D]/10 border border-[#D99A3D]/25 text-[#9A6719] text-xs">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            {hasMissingName && <p className="text-[#DC5252] font-semibold">• Medicine name is required.</p>}
            {hasMissingStrength && <p>• Missing strength (e.g. 500mg).</p>}
            {hasMissingDose && <p>• Missing dosage quantity per intake.</p>}
            {hasMissingDuration && <p>• Missing duration in days.</p>}
            {isScheduleEmpty && !medication.as_needed && <p>• Daily schedule has no time slots selected.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
