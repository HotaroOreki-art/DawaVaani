import type { ReactNode } from 'react';

export type BadgeVariant =
  | 'neutral'
  | 'teal'
  | 'forest'
  | 'warning'
  | 'success'
  | 'muted';

interface StatusBadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  dot?: boolean;
  icon?: ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral:
    'bg-[#F7F7F2] text-[#173B36] border-[#E3E9E3]',
  teal:
    'bg-[#E5F2EE] text-[#0D9488] border-[#0D9488]/20',
  forest:
    'bg-[#123B36] text-white border-[#123B36]',
  warning:
    'bg-[#D99A3D]/10 text-[#9A6719] border-[#D99A3D]/30',
  success:
    'bg-[#E9F0EB] text-[#21845A] border-[#21845A]/20',
  muted:
    'bg-[#F7F7F2] text-[#74827B] border-[#E3E9E3]',
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-[#74827B]',
  teal: 'bg-[#0D9488]',
  forest: 'bg-[#E5F2EE]',
  warning: 'bg-[#D99A3D]',
  success: 'bg-[#21845A]',
  muted: 'bg-[#98A49D]',
};

export function StatusBadge({
  children,
  variant = 'neutral',
  dot = false,
  icon,
  className = '',
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-[0.04em] leading-none whitespace-nowrap ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full shrink-0 ${DOT_CLASSES[variant]}`}
          aria-hidden="true"
        />
      )}
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
