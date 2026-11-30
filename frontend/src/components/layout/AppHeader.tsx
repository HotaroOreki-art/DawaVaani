import {
  ArrowRight,
  ChevronRight,
  Menu,
  RotateCcw,
  Search,
  Smartphone,
  Stethoscope,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDemoStore } from '../../hooks/useDemoStore';
import { Modal } from '../shared/Modal';
import { StatusBadge } from '../shared/StatusBadge';

function getPageMeta(p: string): { crumb: string; title: string } {
  if (p === '/') return { crumb: 'Workspace', title: 'Overview' };
  if (p.startsWith('/capture')) return { crumb: 'Consultation', title: 'Stage 01 · Voice Capture' };
  if (p.startsWith('/review')) return { crumb: 'Consultation', title: 'Stage 02 · Doctor Review' };
  if (p.startsWith('/deliver')) return { crumb: 'Consultation', title: 'Stage 03 · Patient Delivery' };
  if (p.startsWith('/guides')) return { crumb: 'Workspace', title: 'Patient Guides' };
  if (p.startsWith('/history')) return { crumb: 'Workspace', title: 'Demo History' };
  if (p.startsWith('/settings')) return { crumb: 'Workspace', title: 'Settings' };
  return { crumb: 'Workspace', title: 'DawaVaani' };
}

interface Props {
  onMenuClick?: () => void;
}

export function AppHeader({ onMenuClick }: Props) {
  const loc = useLocation();
  const navigate = useNavigate();
  const { state, activeConsultation, setActive, upsertConsultation, resetDemo } = useDemoStore();
  const { crumb, title } = getPageMeta(loc.pathname);

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);

  // Cmd+K / Ctrl+K shortcut for global search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const q = query.trim().toLowerCase();
  const matchedConsultations = state.consultations.filter(
    (c) =>
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.language.toLowerCase().includes(q) ||
      c.id.toLowerCase().includes(q)
  );
  const matchedScenarios = state.presets.filter(
    (s) =>
      !q ||
      s.title.toLowerCase().includes(q) ||
      s.subtitle.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q)
  );
  const healthLabel = state.health
    ? state.health.whisper_ready
      ? 'Local Whisper + Deterministic Engine · Zero API Keys'
      : 'Deterministic Engine · Whisper warming up'
    : 'Backend unreachable';

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--dv-border)] bg-[var(--dv-bg-main)]/90 backdrop-blur-sm">
        <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left: hamburger + breadcrumb & title */}
          <div className="flex items-center gap-2.5 min-w-0">
            {onMenuClick && (
              <button
                onClick={onMenuClick}
                className="lg:hidden flex h-9 w-9 items-center justify-center rounded-xl text-[var(--dv-text-secondary)] hover:bg-[var(--dv-bg-secondary-green)] transition-colors cursor-pointer"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
            )}
            <div className="flex items-center gap-1.5 min-w-0 text-sm">
              <span className="hidden sm:inline text-xs font-medium text-[var(--dv-text-muted)]">
                {crumb}
              </span>
              <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-[var(--dv-text-muted)] shrink-0" />
              <h1 className="text-[14px] sm:text-[15px] font-semibold text-[var(--dv-forest-green)] truncate">
                {title}
              </h1>
            </div>
          </div>

          {/* Right: search + mode + clinician profile menu */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden sm:flex items-center gap-2 rounded-xl border border-[var(--dv-border)] bg-white px-3 py-1.5 hover:border-[#0D9488]/40 transition-colors cursor-pointer"
              aria-label="Open quick search"
            >
              <Search className="h-3.5 w-3.5 text-[var(--dv-text-muted)]" />
              <span className="text-xs text-[var(--dv-text-muted)]">Search cases…</span>
              <kbd className="hidden md:inline-flex items-center rounded bg-[var(--dv-bg-main)] px-1.5 py-0.5 text-[10px] text-[var(--dv-text-muted)] font-mono">
                ⌘K
              </kbd>
            </button>

            <StatusBadge variant="teal" dot>
              {healthLabel}
            </StatusBadge>

            {/* Profile Dropdown Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((p) => !p)}
                className="flex items-center gap-2 rounded-full border border-[var(--dv-border)] bg-white py-1 pl-2.5 pr-1.5 hover:border-[#0D9488]/40 transition-colors cursor-pointer"
                aria-expanded={profileOpen}
                aria-label="Clinician profile menu"
              >
                <Stethoscope className="hidden md:block h-3.5 w-3.5 text-[var(--dv-text-secondary)]" />
                <span className="hidden md:inline text-xs font-medium text-[var(--dv-text-primary)]">
                  Attending Clinician
                </span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--dv-forest-green)] text-[10px] font-semibold text-white">
                  DR
                </span>
              </button>

              {profileOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setProfileOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-60 z-50 rounded-2xl border border-[#E3E9E3] bg-white p-2 shadow-lg space-y-1">
                    <div className="px-3 py-2 border-b border-[#E3E9E3]">
                      <p className="text-xs font-semibold text-[#123B36]">
                        Demo Clinician (Dr. Sample)
                      </p>
                      <p className="text-[11px] text-[#74827B]">
                        {healthLabel}
                      </p>
                    </div>

                    {activeConsultation && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          navigate(`/patient/${activeConsultation.id}`);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#173B36] hover:bg-[#E5F2EE] transition-colors cursor-pointer"
                      >
                        <Smartphone className="h-3.5 w-3.5 text-[#0D9488]" />
                        <span>Open Patient Mobile View</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        resetDemo();
                        navigate('/');
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#DC5252] hover:bg-[#DC5252]/10 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset Demo Data</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Global Quick Search Modal */}
      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Quick Search & Navigation"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl border border-[#0D9488] bg-[#F7F7F2] px-3 py-2.5">
            <Search className="h-4 w-4 text-[#0D9488]" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search consultations, languages, or scenarios..."
              className="w-full bg-transparent text-sm text-[#123B36] placeholder:text-[#98A49D] focus:outline-none"
            />
          </div>

          <div className="space-y-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#98A49D] mb-1.5">
                Active Consultations
              </p>
              <div className="space-y-1">
                {matchedConsultations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActive(c.id);
                      setSearchOpen(false);
                      navigate(c.status === 'VERIFIED' ? '/deliver' : '/review');
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-[#E3E9E3] px-3 py-2 text-left hover:bg-[#E5F2EE]/50 transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#123B36]">{c.title}</p>
                      <p className="text-[11px] text-[#74827B]">
                        {c.language} · {c.status}
                      </p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-[#0D9488]" />
                  </button>
                ))}
                {matchedConsultations.length === 0 && (
                  <p className="text-xs text-[#98A49D] py-1">No matching consultations.</p>
                )}
              </div>
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#98A49D] mb-1.5">
                Start Synthetic Scenario
              </p>
              <div className="space-y-1">
                {matchedScenarios.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      const existing = state.consultations.find((item) => item.scenarioId === s.id);
                      if (existing) {
                        setActive(existing.id);
                      } else {
                        upsertConsultation({
                          id: `rx_${s.id}`,
                          scenarioId: s.id,
                          title: s.title,
                          language: s.subtitle,
                          status: 'DRAFT',
                          date: new Date().toISOString(),
                          prescription: {
                            id: `rx_${s.id}`,
                            status: 'DRAFT',
                            source_transcript: s.transcript,
                            source_language: s.subtitle,
                            language_code: s.language,
                            target_language: 'hi',
                            medications: [],
                            warnings: [],
                            red_flags: [],
                            created_at: new Date().toISOString(),
                          },
                        });
                      }
                      setSearchOpen(false);
                      navigate('/capture');
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-[#E3E9E3] px-3 py-2 text-left hover:bg-[#F7F7F2] transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#123B36]">
                        {s.title} <span className="font-indic text-[#0D9488]">({s.language_label})</span>
                      </p>
                      <p className="text-[11px] text-[#74827B]">{s.description}</p>
                    </div>
                    <span className="text-[10px] font-semibold text-[#0D9488]">Load →</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}
