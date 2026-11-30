import { Sliders, ShieldCheck } from 'lucide-react';
import { useDemoStore } from '../../hooks/useDemoStore';

export function SettingsPage() {
  const { resetDemo, state } = useDemoStore();
  const health = state.health;

  return (
    <div className="mx-auto max-w-[1280px] p-4 sm:p-6 lg:p-8 space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0D9488]">
          PREFERENCES &amp; SYSTEM
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#123B36]">
          Workspace Settings
        </h1>
        <p className="mt-1 text-sm text-[#74827B]">
          Clinic configuration, speech recognition preview, and demo environment options.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[#E3E9E3] bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-[#E3E9E3]">
            <Sliders className="h-4 w-4 text-[#0D9488]" />
            <h2 className="text-sm font-semibold text-[#123B36]">
              Clinical Environment
            </h2>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-2 border-b border-[#E3E9E3]/60">
              <span className="text-[#123B36] font-medium">Operation Mode</span>
              <span className="font-semibold text-[#0D9488] bg-[#E5F2EE] px-2 py-0.5 rounded-md">
                {health?.mode === 'local_deterministic' ? 'Local deterministic' : 'Backend unreachable'}
              </span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-[#E3E9E3]/60">
              <span className="text-[#123B36] font-medium">FastAPI Backend Status</span>
              <span className="text-[#74827B]">
                {health?.status === 'ok' ? 'Connected · zero API keys' : 'Not reachable'}
              </span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-[#123B36] font-medium">Speech-to-Text Engine</span>
              <span className="text-[#74827B]">
                {health?.whisper_ready ? 'faster-whisper base · CPU' : 'Whisper warming up'}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E3E9E3] bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-[#E3E9E3]">
            <ShieldCheck className="h-4 w-4 text-[#21845A]" />
            <h2 className="text-sm font-semibold text-[#123B36]">
              Demo Reset &amp; Storage
            </h2>
          </div>

          <p className="text-xs text-[#74827B] leading-relaxed">
            Edited medications and approved guides stay in memory for this session. Reset reloads the four clinic presets from the backend.
          </p>

          <button
            onClick={resetDemo}
            className="rounded-xl border border-[#DC5252] text-[#DC5252] hover:bg-[#DC5252]/10 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
          >
            Reset All Demo Data
          </button>
        </div>
      </div>
    </div>
  );
}
