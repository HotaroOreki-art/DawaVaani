import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Plus,
  FileText,
  History,
  Settings,
  ChevronLeft,
  X,
} from 'lucide-react';
import { useState } from 'react';

const NAV: { id: string; label: string; icon: typeof LayoutDashboard; path: string }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, path: '/' },
  { id: 'new', label: 'New Consultation', icon: Plus, path: '/capture' },
  { id: 'guides', label: 'Patient Guides', icon: FileText, path: '/guides' },
  { id: 'history', label: 'Demo History', icon: History, path: '/history' },
  { id: 'settings', label: 'Settings', icon: Settings, path: '/settings' },
];

interface Props {
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export function Sidebar({ mobileOpen, onMobileClose }: Props) {
  const loc = useLocation();
  const nav = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const isActive = (p: string) => (p === '/' ? loc.pathname === '/' : loc.pathname.startsWith(p));

  const inner = (
    <div
      className={`flex h-full flex-col bg-[var(--dv-forest-green)] text-white transition-[width] duration-200 ${collapsed ? 'w-[68px]' : 'w-[220px]'}`}
      aria-label="sidebar"
    >
      {/* Brand */}
      <div className={`flex items-center gap-3 px-4 pt-5 pb-4 ${collapsed ? 'justify-center' : ''}`}>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M6 12V10M10 15V7M14 17V5M18 13V9" stroke="#E5F2EE" strokeWidth="2.1" strokeLinecap="round" />
            <circle cx="18" cy="16.5" r="2.2" fill="#0D9488" />
          </svg>
        </div>
        {!collapsed && <span className="text-[15px] font-semibold tracking-tight">DawaVaani</span>}

        {/* Mobile close */}
        <button onClick={onMobileClose} className="ml-auto lg:hidden flex h-7 w-7 items-center justify-center rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer" aria-label="Close menu">
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 px-3 mt-1">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <button
              key={item.id}
              onClick={() => { nav(item.path); onMobileClose(); }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                active ? 'bg-white/15 text-white' : 'text-white/55 hover:bg-white/8 hover:text-white/85'
              } ${collapsed ? 'justify-center' : ''}`}
              title={collapsed ? item.label : undefined}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Collapse (desktop) */}
      <div className="hidden lg:block border-t border-white/10 p-3">
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs text-white/45 hover:bg-white/8 hover:text-white/75 transition-colors cursor-pointer"
        >
          <ChevronLeft className={`h-4 w-4 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <div className="hidden lg:block h-full shrink-0 no-print">{inner}</div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 no-print">
          <div className="absolute inset-0 bg-black/40" onClick={onMobileClose} />
          <div className="relative h-full w-fit">{inner}</div>
        </div>
      )}
    </>
  );
}
