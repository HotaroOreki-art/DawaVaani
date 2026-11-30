import { FileText, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDemoStore } from '../../hooks/useDemoStore';
import { StatusBadge } from '../../components/shared/StatusBadge';

export function GuidesPage() {
  const navigate = useNavigate();
  const { state, setActive } = useDemoStore();

  const handleOpen = (id: string) => {
    setActive(id);
    navigate('/deliver');
  };

  return (
    <div className="mx-auto max-w-[1280px] p-4 sm:p-6 lg:p-8 space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0D9488]">
          PATIENT GUIDES
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#123B36]">
          All Patient Instruction Guides
        </h1>
        <p className="mt-1 text-sm text-[#74827B]">
          Browse, print, or share regional dosing cards and audio guides.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {state.consultations.map((c) => {
          const isVerified = c.status === 'VERIFIED';

          return (
            <div
              key={c.id}
              className="rounded-2xl border border-[#E3E9E3] bg-white p-5 flex flex-col justify-between space-y-4 shadow-xs hover:shadow-md transition-shadow"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <StatusBadge variant="neutral">{c.language}</StatusBadge>
                  <StatusBadge variant={isVerified ? 'success' : 'warning'} dot>
                    {isVerified ? 'VERIFIED' : 'DRAFT'}
                  </StatusBadge>
                </div>

                <h3 className="font-bold text-base text-[#123B36]">
                  {c.title}
                </h3>
                <p className="text-xs text-[#74827B]">
                  {c.prescription.medications.length} medicines • ID: {c.id}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleOpen(c.id)}
                className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#E5F2EE] hover:bg-[#0D9488] text-[#0D9488] hover:text-white p-2.5 text-xs font-semibold transition-colors cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Open Delivery Studio</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
