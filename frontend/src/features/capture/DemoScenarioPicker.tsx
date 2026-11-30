import { CheckCircle2, X } from 'lucide-react';

export interface ScenarioCard {
  id: string;
  title: string;
  subtitle: string;
  languageSymbol: string;
  shortDescription: string;
}

interface DemoScenarioPickerProps {
  scenarios: ScenarioCard[];
  selectedScenarioId: string | null;
  onSelect: (scenario: ScenarioCard) => void;
  onClear?: () => void;
}

export function DemoScenarioPicker({
  scenarios,
  selectedScenarioId,
  onSelect,
  onClear,
}: DemoScenarioPickerProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#74827B]">
            One-Click Demo Presets
          </h2>
          <span className="rounded bg-[#D99A3D]/10 px-2 py-0.5 text-[10px] font-semibold text-[#9A6719]">
            PARSED LOCALLY
          </span>
        </div>

        {selectedScenarioId && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#74827B] hover:text-[#DC5252] transition-colors cursor-pointer"
          >
            <X className="h-3 w-3" />
            <span>Clear selection</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {scenarios.map((scenario) => {
          const isSelected = scenario.id === selectedScenarioId;

          return (
            <button
              key={scenario.id}
              type="button"
              onClick={() => onSelect(scenario)}
              className={`flex flex-col justify-between p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer ${
                isSelected
                  ? 'border-[#0D9488] bg-[#E5F2EE]/45 shadow-[0_4px_16px_-8px_rgba(13,148,136,0.28)] ring-1 ring-[#0D9488]/30'
                  : 'border-[#E3E9E3] bg-white hover:border-[#0D9488]/40 hover:bg-[#F7F7F2]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`font-indic inline-flex items-center rounded-lg px-2.5 py-1 text-sm font-semibold leading-none ${
                      isSelected
                        ? 'bg-[#123B36] text-white'
                        : 'bg-[#E9F0EB] text-[#123B36]'
                    }`}
                  >
                    {scenario.languageSymbol}
                  </span>

                  {isSelected && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" />
                  )}
                </div>

                <h3 className="mt-2.5 text-sm font-semibold text-[#123B36]">
                  {scenario.title}
                </h3>
                <p className="mt-0.5 text-[11px] font-medium text-[#0D9488]">
                  {scenario.subtitle}
                </p>
              </div>

              <p className="mt-2.5 text-xs text-[#74827B] leading-relaxed line-clamp-3">
                {scenario.shortDescription}
              </p>
            </button>
          );
        })}
        {scenarios.length === 0 && (
          <p className="text-xs text-[#74827B] md:col-span-2">Loading demo presets from the local backend…</p>
        )}
      </div>
    </div>
  );
}
