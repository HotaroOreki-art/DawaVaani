const CHIPS = [
  { label: '+ Drink warm water', phrase: 'Drink plenty of warm water' },
  { label: '+ Take rest', phrase: 'Take rest' },
  { label: '+ Complete full course', phrase: 'Complete the full course' },
  { label: '+ Follow up in 5 days', phrase: 'Follow up in 5 days' },
];

interface GeneralInstructionsCardProps {
  items: string[];
  onChange: (next: string[]) => void;
}

export function GeneralInstructionsCard({ items, onChange }: GeneralInstructionsCardProps) {
  const add = (phrase: string) => {
    if (items.some((item) => item.toLowerCase() === phrase.toLowerCase())) return;
    onChange([...items, phrase]);
  };

  return (
    <div className="rounded-2xl border border-[#E3E9E3] bg-white p-5 space-y-3">
      <h2 className="text-xs font-bold uppercase tracking-wider text-[#123B36]">
        General / Miscellaneous Instructions
      </h2>
      <div className="space-y-2">
        {items.map((item, index) => (
          <div key={`${item}-${index}`} className="flex items-center gap-2">
            <input
              value={item}
              onChange={(event) =>
                onChange(items.map((current, currentIndex) => (currentIndex === index ? event.target.value : current)))
              }
              className="flex-1 rounded-xl border border-[#E3E9E3] bg-white px-3 py-2 text-sm text-[#123B36] focus:border-[#0D9488] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onChange(items.filter((_, currentIndex) => currentIndex !== index))}
              className="rounded-xl px-2 py-2 text-xs font-semibold text-[#DC5252] cursor-pointer"
              aria-label={`Remove instruction ${index + 1}`}
            >
              Remove
            </button>
          </div>
        ))}
        {items.length === 0 && <p className="text-xs text-[#98A49D]">No extra instructions yet.</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {CHIPS.map((chip) => (
          <button
            key={chip.phrase}
            type="button"
            onClick={() => add(chip.phrase)}
            className="rounded-full border border-[#0D9488]/30 bg-[#E5F2EE] px-3 py-1 text-[11px] font-semibold text-[#0B7F75] cursor-pointer"
          >
            {chip.label}
          </button>
        ))}
      </div>
    </div>
  );
}
