import { ArrowRight, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { StatusBadge, type BadgeVariant } from '../../components/shared/StatusBadge';
import { useDemoStore } from '../../hooks/useDemoStore';
import type { ConsultationRecord, PrescriptionStatus } from '../../types/prescription';

interface RecentConsultationsProps {
  consultations: ConsultationRecord[];
}

const STATUS_BADGE: Record<PrescriptionStatus, { variant: BadgeVariant; label: string }> = {
  DRAFT: { variant: 'neutral', label: 'DRAFT' },
  REVIEWING: { variant: 'warning', label: 'IN REVIEW' },
  VERIFIED: { variant: 'success', label: 'DEMO VERIFIED' },
};

export function RecentConsultations({ consultations }: RecentConsultationsProps) {
  const navigate = useNavigate();
  const { setActive } = useDemoStore();

  const handleOpen = (c: ConsultationRecord) => {
    setActive(c.id);
    if (c.status === 'VERIFIED') {
      navigate('/deliver');
    } else if (c.status === 'REVIEWING') {
      navigate('/review');
    } else {
      navigate('/capture');
    }
  };

  return (
    <div className="rounded-2xl border border-[#E3E9E3] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(18,59,54,0.04)]">
      <div className="flex items-center justify-between pb-4 border-b border-[#E3E9E3]">
        <div>
          <h2 className="text-base font-semibold text-[#123B36]">
            Recent Consultations
          </h2>
          <p className="text-xs text-[#74827B] mt-0.5">
            Synthetic demo records — select any case to open its active stage.
          </p>
        </div>
        <span className="text-[11px] font-medium text-[#98A49D]">
          {consultations.length} records
        </span>
      </div>

      <div className="divide-y divide-[#E3E9E3]">
        {consultations.map((c) => {
          const isVerified = c.status === 'VERIFIED';
          const badge = STATUS_BADGE[c.status];
          const medCount = c.prescription.medications.length;

          return (
            <div
              key={c.id}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F7F7F2]/50 -mx-2 px-2 rounded-xl transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-semibold text-sm text-[#123B36]">
                    {c.title}
                  </span>
                  <StatusBadge variant="neutral">{c.language}</StatusBadge>
                  <StatusBadge variant={badge.variant} dot>
                    {badge.label}
                  </StatusBadge>
                </div>

                <div className="flex items-center gap-3 sm:gap-4 mt-1.5 text-xs text-[#74827B] flex-wrap">
                  <span className="font-mono text-[11px] text-[#98A49D]">
                    ID: {c.id}
                  </span>
                  <span>•</span>
                  <span>{medCount} medications</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {new Date(c.date).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleOpen(c)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#0D9488] bg-[#E5F2EE] hover:bg-[#0D9488] hover:text-white px-3.5 py-2 text-xs font-semibold text-[#0D9488] transition-colors cursor-pointer shrink-0"
              >
                <span>
                  {isVerified
                    ? 'Open Deliver'
                    : c.status === 'REVIEWING'
                    ? 'Open Review'
                    : 'Open Capture'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
