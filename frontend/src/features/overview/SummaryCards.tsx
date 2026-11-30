import { FileCheck2, FileText, Mic, Sparkles } from 'lucide-react';
import type { ConsultationRecord } from '../../types/prescription';

interface SummaryCardsProps {
  consultations: ConsultationRecord[];
}

export function SummaryCards({ consultations }: SummaryCardsProps) {
  const total = consultations.length;
  const verified = consultations.filter((c) => c.status === 'VERIFIED').length;
  const drafts = total - verified;

  const STATS = [
    {
      label: 'Sample Consultations',
      val: total,
      sub: 'Synthetic demo cases loaded',
      icon: Mic,
      color: 'text-[#123B36] bg-[#E9F0EB]',
    },
    {
      label: 'Drafts in Review',
      val: drafts,
      sub: 'Require clinician sign-off',
      icon: FileText,
      color: 'text-[#9A6719] bg-[#D99A3D]/10',
    },
    {
      label: 'Demo-Verified Prescriptions',
      val: verified,
      sub: 'Clinician-approved guides',
      icon: FileCheck2,
      color: 'text-[#21845A] bg-[#21845A]/10',
    },
    {
      label: 'Patient Guides Ready',
      val: total,
      sub: 'Multilingual dosing cards & TTS',
      icon: Sparkles,
      color: 'text-[#0D9488] bg-[#E5F2EE]',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {STATS.map((stat, i) => {
        const Icon = stat.icon;
        return (
          <div
            key={i}
            className="rounded-2xl border border-[#E3E9E3] bg-white p-5 shadow-[0_1px_2px_rgba(18,59,54,0.04)] hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#74827B]">
                {stat.label}
              </span>
              <span className={`p-2 rounded-xl ${stat.color}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-tight text-[#123B36]">
                {stat.val}
              </span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-[#98A49D]">
                Demo Data
              </span>
            </div>
            <p className="mt-1 text-xs text-[#74827B]">{stat.sub}</p>
          </div>
        );
      })}
    </div>
  );
}
