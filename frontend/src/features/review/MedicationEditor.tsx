import { Plus } from 'lucide-react';
import type { Medication } from '../../types/prescription';
import { MedicationCard } from './MedicationCard';

interface MedicationEditorProps {
  medications: Medication[];
  onUpdateMedication: (updated: Medication) => void;
  onDeleteMedication: (id: string) => void;
  onAddMedication: () => void;
}

export function MedicationEditor({
  medications,
  onUpdateMedication,
  onDeleteMedication,
  onAddMedication,
}: MedicationEditorProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#123B36]">
          Medications ({medications.length})
        </h2>
        <button
          type="button"
          onClick={onAddMedication}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D9488] bg-white px-3 py-1.5 text-xs font-semibold text-[#0D9488] hover:bg-[#E5F2EE] transition-colors cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Medicine</span>
        </button>
      </div>

      {medications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CFD9CF] bg-white p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-[#123B36]">
            No medications in this draft
          </p>
          <p className="text-xs text-[#74827B]">
            Add a medicine manually or return to Stage 01 to load a synthetic demo scenario.
          </p>
          <button
            type="button"
            onClick={onAddMedication}
            className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B7F75] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add First Medicine</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {medications.filter((med) => !med.as_needed).map((med) => (
            <MedicationCard
              key={med.id}
              medication={med}
              index={medications.findIndex((item) => item.id === med.id)}
              onUpdate={onUpdateMedication}
              onDelete={onDeleteMedication}
            />
          ))}
          {medications.some((med) => med.as_needed) && (
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A6719] pt-1">
              Only When Needed (SOS)
            </p>
          )}
          {medications.filter((med) => med.as_needed).map((med) => (
            <MedicationCard
              key={med.id}
              medication={med}
              index={medications.findIndex((item) => item.id === med.id)}
              onUpdate={onUpdateMedication}
              onDelete={onDeleteMedication}
            />
          ))}
        </div>
      )}
    </div>
  );
}
