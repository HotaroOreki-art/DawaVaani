import { ShieldAlert } from 'lucide-react';

const CHIPS = [
  { label: '+ Chest pain / breathing trouble', phrase: 'chest pain or breathing trouble' },
  { label: '+ Skin rash', phrase: 'skin rash' },
  { label: '+ Return if pain or symptoms worsen', phrase: 'return if pain or symptoms worsen' },
];

interface ReturnWarningCardProps {
  value: string;
  onChange: (next: string) => void;
}

export function ReturnWarningCard({ value, onChange }: ReturnWarningCardProps) {
  const addChip = (phrase: string) => {
    if (value.toLowerCase().includes(phrase)) return;
    onChange(value.trim() ? `${value.trim()}. ${phrase}` : phrase);
  };

  return (
    <div className="rounded-2xl border border-[#DC5252]/30 bg-[#DC5252]/5 p-5 space-y-3">
      <div className="flex items-center gap-2 text-[#DC5252]">
        <ShieldAlert className="h-4 w-4" />
        <h2 className="text-xs font-bold uppercase tracking-wider">Warning / When to Return to Clinic</h2>
      </div>
      <p className="text-xs text-[#74827B]">
        This is the last line the patient hears. Confirm it before Approve &amp; Generate.
      </p>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        placeholder="Come back to the clinic if chest pain or breathing trouble"
        className="w-full rounded-xl border border-[#DC5252]/20 bg-white p-3 text-sm text-[#123B36] focus:border-[#DC5252] focus:outline-none"
      />
      <div className="flex flex-wrap gap-2">
        {CHIPS.map((chip) => (
          <button
            key={chip.phrase}
            type="button"
            onClick={() => addChip(chip.phrase)}
            className="rounded-full border border-[#DC5252]/30 bg-white px-3 py-1 text-[11px] font-semibold text-[#DC5252] hover:bg-[#DC5252]/10 cursor-pointer"
          >
            {chip.label}
          </button>
        ))}
      </div>
    </div>
  );
}
