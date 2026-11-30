import { Check, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { WorkflowStageId } from '../../types/prescription';

interface WorkflowStage {
  id: WorkflowStageId;
  number: string;
  label: string;
  subtitle: string;
  route: string;
}

const STAGES: WorkflowStage[] = [
  {
    id: 'CAPTURE',
    number: '01',
    label: 'CAPTURE',
    subtitle: 'Record or select consultation',
    route: '/capture',
  },
  {
    id: 'REVIEW',
    number: '02',
    label: 'REVIEW',
    subtitle: 'Doctor verification & dosages',
    route: '/review',
  },
  {
    id: 'DELIVER',
    number: '03',
    label: 'DELIVER',
    subtitle: 'Patient instructions & audio',
    route: '/deliver',
  },
];

interface WorkflowStepperProps {
  activeStage: WorkflowStageId;
  completedStages?: WorkflowStageId[];
  isApproved?: boolean;
}

export function WorkflowStepper({
  activeStage,
  completedStages = [],
  isApproved = false,
}: WorkflowStepperProps) {
  const navigate = useNavigate();

  return (
    <nav aria-label="Consultation workflow stages" className="w-full">
      <ol className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {STAGES.map((stage) => {
          const isActive = stage.id === activeStage;
          const isCompleted = completedStages.includes(stage.id);
          const isDeliverLocked = stage.id === 'DELIVER' && !isApproved && !isActive;

          return (
            <li key={stage.id} aria-current={isActive ? 'step' : undefined}>
              <button
                type="button"
                disabled={isDeliverLocked}
                title={isDeliverLocked ? 'Approve & Generate in Stage 02 to unlock patient delivery' : undefined}
                onClick={() => {
                  if (!isDeliverLocked) navigate(stage.route);
                }}
                className={`w-full flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-all duration-200 ${
                  isActive
                    ? 'border-[#0D9488]/40 bg-white shadow-[0_1px_2px_rgba(18,59,54,0.04),0_8px_20px_-12px_rgba(13,148,136,0.18)] ring-1 ring-[#0D9488]/20 cursor-pointer'
                    : isDeliverLocked
                    ? 'border-[#E3E9E3] bg-[#F7F7F2]/80 opacity-65 cursor-not-allowed'
                    : isCompleted
                    ? 'border-[#E3E9E3] bg-[#E9F0EB]/60 hover:bg-white cursor-pointer'
                    : 'border-[#E3E9E3] bg-[#FFFFFF]/60 hover:bg-white hover:border-[#0D9488]/30 cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-semibold tracking-wide ${
                      isActive
                        ? 'bg-[#123B36] text-white'
                        : isCompleted
                        ? 'bg-[#21845A] text-white'
                        : 'bg-[#E9F0EB] text-[#74827B]'
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      stage.number
                    )}
                  </span>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-xs font-semibold tracking-[0.08em] ${
                          isActive ? 'text-[#123B36]' : 'text-[#74827B]'
                        }`}
                      >
                        {stage.label}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#74827B] truncate">
                      {stage.subtitle}
                    </p>
                  </div>
                </div>

                <div>
                  {isActive && (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#E5F2EE] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#0D9488]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488]" />
                      Active
                    </span>
                  )}
                  {isDeliverLocked && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F7F7F2] px-2 py-0.5 text-[10px] font-medium text-[#98A49D] border border-[#E3E9E3]">
                      <Lock className="h-2.5 w-2.5" />
                      Approve first
                    </span>
                  )}
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
