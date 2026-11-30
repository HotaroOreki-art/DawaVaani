import { Moon, Sun, Sunrise } from 'lucide-react';
import type { MedicationSchedule } from '../../types/prescription';

interface ScheduleEditorProps {
  schedule: MedicationSchedule;
  onChange: (schedule: MedicationSchedule) => void;
}

export function ScheduleEditor({ schedule, onChange }: ScheduleEditorProps) {
  const toggle = (slot: keyof MedicationSchedule) => {
    onChange({ ...schedule, [slot]: !schedule[slot] });
  };

  const SLOTS: {
    key: keyof MedicationSchedule;
    label: string;
    sub: string;
    icon: typeof Sunrise;
  }[] = [
    { key: 'morning', label: 'Morning', sub: 'Subah', icon: Sunrise },
    { key: 'afternoon', label: 'Afternoon', sub: 'Dopahar', icon: Sun },
    { key: 'night', label: 'Night', sub: 'Raat', icon: Moon },
  ];

  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-semibold uppercase tracking-wider text-[#74827B]">
        Daily Schedule
      </label>
      <div className="grid grid-cols-3 gap-2">
        {SLOTS.map((slot) => {
          const Icon = slot.icon;
          const active = schedule[slot.key];

          return (
            <button
              key={slot.key}
              type="button"
              onClick={() => toggle(slot.key)}
              className={`flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all cursor-pointer ${
                active
                  ? 'border-[#0D9488] bg-[#E5F2EE] text-[#123B36] font-semibold shadow-xs'
                  : 'border-[#E3E9E3] bg-[#F7F7F2]/50 text-[#98A49D] hover:bg-[#F7F7F2]'
              }`}
            >
              <Icon
                className={`h-4 w-4 ${
                  active ? 'text-[#0D9488]' : 'text-[#98A49D]'
                }`}
              />
              <span className="text-xs font-medium mt-1">{slot.label}</span>
              <span className="text-[10px] text-[#74827B]">{slot.sub}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
