import { Globe } from 'lucide-react';
import { LANGUAGE_LABELS, LANGUAGE_NATIVE, type SupportedLanguage } from '../../types/prescription';

interface LanguageSelectorProps {
  selectedLanguage: SupportedLanguage;
  onSelect: (lang: SupportedLanguage) => void;
}

const LANGUAGES: SupportedLanguage[] = ['en', 'hi', 'kn', 'mr', 'ta'];

export function LanguageSelector({
  selectedLanguage,
  onSelect,
}: LanguageSelectorProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-[11px] font-semibold uppercase tracking-wider text-[#74827B] flex items-center gap-1.5">
          <Globe className="h-3.5 w-3.5 text-[#0D9488]" />
          <span>Patient Instruction Language</span>
        </label>
        <span className="text-[10px] font-medium text-[#98A49D]">
          Vernacular Audio &amp; Text
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {LANGUAGES.map((lang) => {
          const isSelected = selectedLanguage === lang;

          return (
            <button
              key={lang}
              type="button"
              onClick={() => onSelect(lang)}
              className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                isSelected
                  ? 'border-[#0D9488] bg-[#E5F2EE] text-[#123B36] font-bold shadow-xs ring-1 ring-[#0D9488]/30'
                  : 'border-[#E3E9E3] bg-white text-[#74827B] hover:bg-[#F7F7F2]'
              }`}
            >
              <span className="font-indic text-sm font-semibold">
                {LANGUAGE_NATIVE[lang]}
              </span>
              <span className="text-[10px] text-[#74827B]">
                {LANGUAGE_LABELS[lang]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
