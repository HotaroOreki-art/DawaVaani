import {
  FileCheck2,
  History,
  Mic,
  Plus,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useDemoStore } from '../../hooks/useDemoStore';
import { RecentConsultations } from './RecentConsultations';
import { SummaryCards } from './SummaryCards';

export function OverviewPage() {
  const navigate = useNavigate();
  const { state, resetDemo, startBlankConsultation } = useDemoStore();

  const handleStartNew = () => {
    startBlankConsultation();
    navigate('/capture');
  };

  return (
    <div className="mx-auto max-w-[1280px] p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Welcome Banner */}
      <section className="rounded-3xl border border-[#E3E9E3] bg-gradient-to-r from-white via-white to-[#E5F2EE]/40 p-6 sm:p-8 shadow-[0_1px_2px_rgba(18,59,54,0.04)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center rounded-md bg-[#123B36] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                DawaVaani Workspace
              </span>
              <StatusBadge variant="warning" dot>
                DEMO DATA · SYNTHETIC — NOT FOR CLINICAL USE
              </StatusBadge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#123B36]">
              Good morning. Let&apos;s make every instruction clear.
            </h1>
            <p className="text-sm text-[#74827B] leading-relaxed">
              Your clinical workspace for understanding, verifying, and communicating
              prescriptions in India&apos;s regional languages. Clinician sign-off
              keeps patients safe.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleStartNew}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#0D9488] hover:bg-[#0B7F75] text-white px-5 py-3 text-sm font-semibold shadow-md transition-all duration-200 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Start new consultation</span>
            </button>
            <button
              type="button"
              onClick={resetDemo}
              title="Reset all demo cases to initial state"
              className="inline-flex items-center gap-1.5 rounded-2xl border border-[#E3E9E3] bg-white hover:bg-[#F7F7F2] text-[#74827B] hover:text-[#173B36] px-3.5 py-3 text-xs font-medium transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Demo</span>
            </button>
          </div>
        </div>
      </section>

      {/* Summary KPI Cards */}
      <SummaryCards consultations={state.consultations} />

      {/* Quick Action Bar */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => navigate('/capture')}
          className="flex items-center gap-3 p-4 rounded-2xl border border-[#E3E9E3] bg-white hover:border-[#0D9488]/50 hover:bg-[#E5F2EE]/30 transition-all text-left cursor-pointer group"
        >
          <div className="p-2.5 rounded-xl bg-[#E9F0EB] text-[#123B36] group-hover:bg-[#123B36] group-hover:text-white transition-colors">
            <Mic className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xs font-semibold text-[#123B36]">Record Consultation</h2>
            <p className="text-[11px] text-[#74827B]">Stage 01 Voice Capture</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/review')}
          className="flex items-center gap-3 p-4 rounded-2xl border border-[#E3E9E3] bg-white hover:border-[#0D9488]/50 hover:bg-[#E5F2EE]/30 transition-all text-left cursor-pointer group"
        >
          <div className="p-2.5 rounded-xl bg-[#E5F2EE] text-[#0D9488] group-hover:bg-[#0D9488] group-hover:text-white transition-colors">
            <FileCheck2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xs font-semibold text-[#123B36]">Open Sample Prescription</h2>
            <p className="text-[11px] text-[#74827B]">Stage 02 Doctor Review</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/deliver')}
          className="flex items-center gap-3 p-4 rounded-2xl border border-[#E3E9E3] bg-white hover:border-[#0D9488]/50 hover:bg-[#E5F2EE]/30 transition-all text-left cursor-pointer group"
        >
          <div className="p-2.5 rounded-xl bg-[#E9F0EB] text-[#21845A] group-hover:bg-[#21845A] group-hover:text-white transition-colors">
            <Volume2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xs font-semibold text-[#123B36]">Preview Patient Guide</h2>
            <p className="text-[11px] text-[#74827B]">Stage 03 Delivery Studio</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/history')}
          className="flex items-center gap-3 p-4 rounded-2xl border border-[#E3E9E3] bg-white hover:border-[#0D9488]/50 hover:bg-[#E5F2EE]/30 transition-all text-left cursor-pointer group"
        >
          <div className="p-2.5 rounded-xl bg-[#D99A3D]/10 text-[#9A6719] group-hover:bg-[#9A6719] group-hover:text-white transition-colors">
            <History className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xs font-semibold text-[#123B36]">View Recent Demo Cases</h2>
            <p className="text-[11px] text-[#74827B]">{state.consultations.length} consultation records</p>
          </div>
        </button>
      </section>

      {/* Main Grid: Consultations & 3-Stage Explanation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <RecentConsultations consultations={state.consultations} />
        </div>

        {/* Product Workflow Overview Card */}
        <aside className="rounded-2xl border border-[#E3E9E3] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(18,59,54,0.04)] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E3E9E3]">
            <h2 className="text-sm font-semibold text-[#123B36]">
              Clinical Workflow
            </h2>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#0D9488]">
              3 Steps
            </span>
          </div>

          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#123B36] text-white text-xs font-bold">
                01
              </span>
              <div>
                <h3 className="text-xs font-semibold text-[#123B36]">
                  Voice Capture
                </h3>
                <p className="text-[11px] text-[#74827B] mt-0.5 leading-relaxed">
                  Doctor dictates in Hinglish, Kannada, or Marathi. Speech is transcribed and medicines are recognized.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0D9488] text-white text-xs font-bold">
                02
              </span>
              <div>
                <h3 className="text-xs font-semibold text-[#123B36]">
                  Doctor Verification
                </h3>
                <p className="text-[11px] text-[#74827B] mt-0.5 leading-relaxed">
                  Doctor verifies dosages, timings, food relation, and red flags. Nothing reaches the patient unverified.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#21845A] text-white text-xs font-bold">
                03
              </span>
              <div>
                <h3 className="text-xs font-semibold text-[#123B36]">
                  Patient Instructions
                </h3>
                <p className="text-[11px] text-[#74827B] mt-0.5 leading-relaxed">
                  System produces clear visual dosing cards, vernacular voice guidance, printable cards, and QR links.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#F7F7F2] p-3 text-xs text-[#74827B] space-y-1 border border-[#E3E9E3]">
            <p className="font-semibold text-[#123B36] text-[11px] uppercase tracking-wider">
              Safety Guarantee
            </p>
            <p className="text-[11px] leading-relaxed">
              Stage 03 displays a <span className="font-semibold text-[#9A6719]">PREVIEW ONLY</span> banner until the doctor explicitly approves Stage 02.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
