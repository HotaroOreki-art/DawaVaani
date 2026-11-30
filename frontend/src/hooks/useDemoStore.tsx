import { createContext, useCallback, useContext, useEffect, useReducer, type ReactNode } from 'react';
import { DEMO_SCENARIOS } from '../data/demoScenarios';
import { getHealth, getPresets, parseTranscript, type ApiPreset, type HealthInfo } from '../services/dawavaaniApi';
import { consultationFromParse, recomputeSafety } from '../services/mapParsed';
import type {
  ConsultationRecord,
  Medication,
  Prescription,
  PrescriptionStatus,
  SupportedLanguage,
} from '../types/prescription';

/* ─── State ──────────────────────────────────────────────── */
export interface DemoState {
  consultations: ConsultationRecord[];
  activeConsultationId: string | null;
  selectedLanguage: SupportedLanguage;
  presets: ApiPreset[];
  health: HealthInfo | null;
  boot: number;
}

/* ─── Actions ────────────────────────────────────────────── */
type Action =
  | { type: 'ADD_CONSULTATION'; consultation: ConsultationRecord }
  | { type: 'SET_ACTIVE'; id: string | null }
  | { type: 'UPDATE_TRANSCRIPT'; id: string; transcript: string }
  | { type: 'UPDATE_MEDICATIONS'; id: string; medications: Medication[] }
  | { type: 'UPDATE_WARNINGS'; id: string; warnings: string[]; red_flags: string[]; red_flag_symptom?: string | null }
  | { type: 'UPDATE_GENERAL'; id: string; general_instructions: string[] }
  | { type: 'UPDATE_STATUS'; id: string; status: PrescriptionStatus }
  | { type: 'APPROVE'; id: string }
  | { type: 'SET_LANGUAGE'; language: SupportedLanguage }
  | { type: 'RESET' }
  | { type: 'SET_PRESETS'; presets: ApiPreset[] }
  | { type: 'SET_HEALTH'; health: HealthInfo | null }
  | { type: 'HYDRATE'; consultations: ConsultationRecord[] }
  | { type: 'UPSERT'; consultation: ConsultationRecord }
  | { type: 'APPLY_GUIDE'; id: string; prescription: Prescription };

/* ─── Helpers ────────────────────────────────────────────── */
let _counter = 0;
function generateId(prefix = 'rx'): string {
  _counter++;
  return `${prefix}_${Date.now().toString(36)}_${_counter}`;
}

export function generateDemoHash(rx: Prescription): string {
  const raw =
    JSON.stringify(rx.medications.map((m) => `${m.drug_name}|${m.strength}|${m.duration_days}`)) +
    rx.id;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) hash = ((hash << 5) - hash + raw.charCodeAt(i)) | 0;
  return `DEMO_${Math.abs(hash).toString(16).toUpperCase().padStart(8, '0')}`;
}

export function createConsultationFromScenario(
  scenarioId: string,
  options?: { status?: PrescriptionStatus; minutesAgo?: number }
): ConsultationRecord | null {
  const sc = DEMO_SCENARIOS.find((s) => s.id === scenarioId);
  if (!sc) return null;
  const id = generateId('demo');
  const created = new Date(Date.now() - (options?.minutesAgo ?? 0) * 60_000).toISOString();
  const status: PrescriptionStatus = options?.status ?? 'DRAFT';

  const rx: Prescription = {
    id,
    status,
    source_transcript: sc.syntheticTranscript,
    source_language: sc.language,
    target_language: 'en',
    medications: sc.medications.map((m) => ({
      ...m,
      id: `${m.id}_${id.slice(-4)}`,
      schedule: { ...m.schedule },
      warnings: [...m.warnings],
    })),
    warnings: [...sc.warnings],
    red_flags: [...sc.red_flags],
    created_at: created,
  };

  if (status === 'VERIFIED') {
    rx.approval = {
      approved_at: created,
      approved_by: 'Demo Clinician (Dr. Sample)',
      demo_hash: generateDemoHash(rx),
      is_demo: true,
    };
  }

  return {
    id,
    scenarioId: sc.id,
    title: sc.title,
    language: sc.language,
    status,
    date: created,
    prescription: rx,
  };
}

export function createBlankConsultation(): ConsultationRecord {
  const id = generateId('custom');
  const now = new Date().toISOString();
  return {
    id,
    scenarioId: 'custom',
    title: 'Custom Consultation Draft',
    language: 'Hindi + English',
    status: 'DRAFT',
    date: now,
    prescription: {
      id,
      status: 'DRAFT',
      source_transcript: '',
      source_language: 'Hindi + English',
      target_language: 'en',
      medications: [],
      warnings: [],
      red_flags: [],
      created_at: now,
    },
  };
}

/* ─── Reducer ────────────────────────────────────────────── */
function updateConsultation(
  state: DemoState,
  id: string,
  fn: (c: ConsultationRecord) => ConsultationRecord
): DemoState {
  return {
    ...state,
    consultations: state.consultations.map((c) => (c.id === id ? fn(c) : c)),
  };
}

function reducer(state: DemoState, action: Action): DemoState {
  switch (action.type) {
    case 'ADD_CONSULTATION':
      return {
        ...state,
        consultations: [action.consultation, ...state.consultations],
        activeConsultationId: action.consultation.id,
      };
    case 'SET_ACTIVE':
      return { ...state, activeConsultationId: action.id };
    case 'UPDATE_TRANSCRIPT':
      return updateConsultation(state, action.id, (c) => ({
        ...c,
        prescription: { ...c.prescription, source_transcript: action.transcript },
      }));
    case 'UPDATE_MEDICATIONS':
      return updateConsultation(state, action.id, (c) => {
        const nextStatus: PrescriptionStatus =
          c.status === 'VERIFIED' ? 'REVIEWING' : c.status;
        return {
          ...c,
          status: nextStatus,
          prescription: {
            ...c.prescription,
            status: nextStatus,
            approval: undefined,
            audio_url: null,
            patient_script_local: null,
            guide_lines: undefined,
            localized_general_instructions: undefined,
            medications: action.medications.map(recomputeSafety),
          },
        };
      });
    case 'UPDATE_GENERAL':
      return updateConsultation(state, action.id, (c) => {
        const nextStatus: PrescriptionStatus =
          c.status === 'VERIFIED' ? 'REVIEWING' : c.status;
        return {
          ...c,
          status: nextStatus,
          prescription: {
            ...c.prescription,
            status: nextStatus,
            approval: c.status === 'VERIFIED' ? undefined : c.prescription.approval,
            audio_url: c.status === 'VERIFIED' ? null : c.prescription.audio_url,
            patient_script_local: c.status === 'VERIFIED' ? null : c.prescription.patient_script_local,
            guide_lines: c.status === 'VERIFIED' ? undefined : c.prescription.guide_lines,
            localized_general_instructions:
              c.status === 'VERIFIED' ? undefined : c.prescription.localized_general_instructions,
            general_instructions: action.general_instructions,
          },
        };
      });
    case 'UPDATE_WARNINGS':
      return updateConsultation(state, action.id, (c) => {
        const nextStatus: PrescriptionStatus =
          c.status === 'VERIFIED' ? 'REVIEWING' : c.status;
        return {
          ...c,
          status: nextStatus,
          prescription: {
            ...c.prescription,
            status: nextStatus,
            approval: c.status === 'VERIFIED' ? undefined : c.prescription.approval,
            audio_url: c.status === 'VERIFIED' ? null : c.prescription.audio_url,
            patient_script_local: c.status === 'VERIFIED' ? null : c.prescription.patient_script_local,
            guide_lines: c.status === 'VERIFIED' ? undefined : c.prescription.guide_lines,
            localized_general_instructions:
              c.status === 'VERIFIED' ? undefined : c.prescription.localized_general_instructions,
            warnings: action.warnings,
            red_flags: action.red_flags,
            red_flag_symptom:
              action.red_flag_symptom !== undefined
                ? action.red_flag_symptom
                : action.red_flags.filter(Boolean).join('. ') || null,
          },
        };
      });
    case 'UPDATE_STATUS':
      return updateConsultation(state, action.id, (c) => ({
        ...c,
        status: action.status,
        prescription: { ...c.prescription, status: action.status },
      }));
    case 'APPROVE': {
      const now = new Date().toISOString();
      return updateConsultation(state, action.id, (c) => ({
        ...c,
        status: 'VERIFIED' as const,
        prescription: {
          ...c.prescription,
          status: 'VERIFIED' as const,
          approval: {
            approved_at: now,
            approved_by: 'Demo Clinician (Dr. Sample)',
            demo_hash: generateDemoHash(c.prescription),
            is_demo: true as const,
          },
        },
      }));
    }
    case 'SET_LANGUAGE':
      return { ...state, selectedLanguage: action.language };
    case 'SET_PRESETS':
      return { ...state, presets: action.presets };
    case 'SET_HEALTH':
      return { ...state, health: action.health };
    case 'HYDRATE': {
      const preferred =
        action.consultations.find((item) => item.scenarioId === 'hinglish_missing_duration') ??
        action.consultations[0];
      return {
        ...state,
        consultations: action.consultations,
        activeConsultationId: preferred?.id ?? null,
      };
    }
    case 'UPSERT': {
      const byId = state.consultations.findIndex((item) => item.id === action.consultation.id);
      const byScenario = state.consultations.findIndex(
        (item) => item.scenarioId === action.consultation.scenarioId && item.scenarioId !== 'voice' && item.scenarioId !== 'custom'
      );
      const existing = byId >= 0 ? byId : byScenario;
      const consultations =
        existing >= 0
          ? state.consultations.map((item, index) => (index === existing ? action.consultation : item))
          : [action.consultation, ...state.consultations];
      return { ...state, consultations, activeConsultationId: action.consultation.id };
    }
    case 'APPLY_GUIDE':
      return updateConsultation(state, action.id, (item) => ({
        ...item,
        status: 'VERIFIED',
        prescription: action.prescription,
      }));
    case 'RESET':
      _counter = 0;
      return { ...mkInitial(), boot: state.boot + 1 };
    default:
      return state;
  }
}

/* ─── Initial State (3 realistic synthetic records) ───────── */
function mkInitial(): DemoState {
  return {
    consultations: [],
    activeConsultationId: null,
    selectedLanguage: 'hi',
    presets: [],
    health: null,
    boot: 0,
  };
}

/* ─── Context ────────────────────────────────────────────── */
interface StoreCtx {
  state: DemoState;
  activeConsultation: ConsultationRecord | null;
  getConsultation: (id: string) => ConsultationRecord | undefined;
  startConsultation: (scenarioId: string) => string | null;
  startBlankConsultation: () => string;
  setActive: (id: string | null) => void;
  updateTranscript: (id: string, transcript: string) => void;
  updateMedications: (id: string, medications: Medication[]) => void;
  updateWarnings: (id: string, warnings: string[], red_flags: string[], red_flag_symptom?: string | null) => void;
  updateGeneral: (id: string, general_instructions: string[]) => void;
  updateStatus: (id: string, status: PrescriptionStatus) => void;
  approve: (id: string) => void;
  setLanguage: (lang: SupportedLanguage) => void;
  resetDemo: () => void;
  upsertConsultation: (consultation: ConsultationRecord) => void;
  applyGuide: (id: string, prescription: Prescription) => void;
}

const Ctx = createContext<StoreCtx | null>(null);

export function DemoStoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, null, mkInitial);

  const activeConsultation =
    state.consultations.find((c) => c.id === state.activeConsultationId) ?? null;

  const getConsultation = useCallback(
    (id: string) => state.consultations.find((c) => c.id === id),
    [state.consultations]
  );

  const startConsultation = useCallback((scenarioId: string): string | null => {
    const c = createConsultationFromScenario(scenarioId);
    if (!c) return null;
    dispatch({ type: 'ADD_CONSULTATION', consultation: c });
    return c.id;
  }, []);

  const startBlankConsultation = useCallback((): string => {
    const c = createBlankConsultation();
    dispatch({ type: 'ADD_CONSULTATION', consultation: c });
    return c.id;
  }, []);

  const setActive = useCallback((id: string | null) => dispatch({ type: 'SET_ACTIVE', id }), []);
  const updateTranscript = useCallback(
    (id: string, t: string) => dispatch({ type: 'UPDATE_TRANSCRIPT', id, transcript: t }),
    []
  );
  const updateMedications = useCallback(
    (id: string, m: Medication[]) => dispatch({ type: 'UPDATE_MEDICATIONS', id, medications: m }),
    []
  );
  const updateWarnings = useCallback(
    (id: string, w: string[], r: string[], symptom?: string | null) =>
      dispatch({
        type: 'UPDATE_WARNINGS',
        id,
        warnings: w,
        red_flags: r,
        red_flag_symptom: symptom,
      }),
    []
  );
  const updateGeneral = useCallback(
    (id: string, general_instructions: string[]) =>
      dispatch({ type: 'UPDATE_GENERAL', id, general_instructions }),
    []
  );
  const updateStatus = useCallback(
    (id: string, s: PrescriptionStatus) => dispatch({ type: 'UPDATE_STATUS', id, status: s }),
    []
  );
  const approve = useCallback((id: string) => dispatch({ type: 'APPROVE', id }), []);
  const setLanguage = useCallback(
    (l: SupportedLanguage) => dispatch({ type: 'SET_LANGUAGE', language: l }),
    []
  );
  const resetDemo = useCallback(() => dispatch({ type: 'RESET' }), []);
  const upsertConsultation = useCallback(
    (consultation: ConsultationRecord) => dispatch({ type: 'UPSERT', consultation }),
    []
  );
  const applyGuide = useCallback(
    (id: string, prescription: Prescription) => dispatch({ type: 'APPLY_GUIDE', id, prescription }),
    []
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const health = await getHealth();
        if (cancelled) return;
        dispatch({ type: 'SET_HEALTH', health });
        const presets = await getPresets();
        if (cancelled) return;
        dispatch({ type: 'SET_PRESETS', presets });
        const consultations = await Promise.all(
          presets.map(async (preset) => consultationFromParse(await parseTranscript(preset.transcript, preset.language), preset))
        );
        if (!cancelled) dispatch({ type: 'HYDRATE', consultations });
      } catch {
        if (!cancelled) dispatch({ type: 'SET_HEALTH', health: null });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [state.boot]);

  return (
    <Ctx.Provider
      value={{
        state,
        activeConsultation,
        getConsultation,
        startConsultation,
        startBlankConsultation,
        setActive,
        updateTranscript,
        updateMedications,
        updateWarnings,
        updateGeneral,
        updateStatus,
        approve,
        setLanguage,
        resetDemo,
        upsertConsultation,
        applyGuide,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useDemoStore(): StoreCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useDemoStore must be used within DemoStoreProvider');
  return ctx;
}
