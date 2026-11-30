import type { ReactNode } from 'react';

interface SectionHeaderProps {
  eyebrow: string;
  title?: string;
  description?: string;
  action?: ReactNode;
  dark?: boolean;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  dark = false,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="space-y-1.5 min-w-0">
        <p
          className={`text-[11px] font-semibold uppercase tracking-[0.12em] ${
            dark ? 'text-[#98A49D]' : 'text-[#74827B]'
          }`}
        >
          {eyebrow}
        </p>
        {title && (
          <h2
            className={`text-xl sm:text-[22px] font-semibold tracking-tight leading-snug ${
              dark ? 'text-white' : 'text-[#123B36]'
            }`}
          >
            {title}
          </h2>
        )}
        {description && (
          <p
            className={`text-sm leading-relaxed max-w-2xl ${
              dark ? 'text-[#E9F0EB]/80' : 'text-[#74827B]'
            }`}
          >
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
