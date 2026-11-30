import { Clock, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDemoStore } from '../../hooks/useDemoStore';
import { StatusBadge } from '../../components/shared/StatusBadge';

export function HistoryPage() {
  const navigate = useNavigate();
  const { state, resetDemo, setActive } = useDemoStore();

  return (
    <div className="mx-auto max-w-[1280px] p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0D9488]">
            CONSULTATION LOGS
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#123B36]">
            Demo Consultation History
          </h1>
          <p className="mt-1 text-sm text-[#74827B]">
            All simulated consultations processed in this session.
          </p>
        </div>

        <button
          onClick={resetDemo}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E3E9E3] bg-white px-3.5 py-2 text-xs font-semibold text-[#74827B] hover:text-[#123B36] cursor-pointer shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Session Data</span>
        </button>
      </div>

      <div className="rounded-2xl border border-[#E3E9E3] bg-white divide-y divide-[#E3E9E3]">
        {state.consultations.map((c) => (
          <div
            key={c.id}
            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F7F7F2]/40 transition-colors"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm text-[#123B36]">{c.title}</span>
                <StatusBadge variant="neutral">{c.language}</StatusBadge>
                <StatusBadge variant={c.status === 'VERIFIED' ? 'success' : 'warning'} dot>
                  {c.status}
                </StatusBadge>
              </div>
              <p className="text-xs text-[#74827B] font-mono">
                ID: {c.id} • {c.prescription.medications.length} medicines
              </p>
              <p className="text-[11px] text-[#98A49D] flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {new Date(c.date).toLocaleString()}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setActive(c.id);
                  navigate('/review');
                }}
                className="rounded-xl border border-[#E3E9E3] bg-[#F7F7F2] hover:bg-[#E9F0EB] px-3 py-1.5 text-xs font-semibold text-[#123B36] cursor-pointer"
              >
                Review
              </button>
              <button
                onClick={() => {
                  setActive(c.id);
                  navigate('/deliver');
                }}
                className="rounded-xl bg-[#0D9488] hover:bg-[#0B7F75] text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
              >
                Delivery Guide
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
