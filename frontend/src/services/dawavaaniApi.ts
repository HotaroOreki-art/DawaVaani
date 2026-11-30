const BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export interface ApiMedication {
  id: string;
  name: string;
  strength: string | null;
  morning: number;
  afternoon: number;
  night: number;
  as_needed: boolean;
  as_needed_reason: string | null;
  meal_timing: string;
  duration_days: number | null;
  confidence: number;
  missing_fields: string[];
  lasa_warning: string | null;
  generic_composition?: string | null;
  verified_in_indian_db?: boolean;
  suggested_match?: string | null;
  suggested_composition?: string | null;
  suggestions?: string[];
}

export interface ApiParseResponse {
  transcript: string;
  patient_name: string | null;
  medications: ApiMedication[];
  warnings: string[];
  requires_doctor_confirmation: boolean;
  red_flag_symptom: string | null;
  red_flag_codes?: string[];
  general_instructions?: string[];
  overall_confidence: number;
  mode: string;
  language?: string | null;
  corrections_applied?: string[];
}

export interface ApiPreset {
  id: string;
  title: string;
  subtitle: string;
  language: string;
  language_label: string;
  description: string;
  transcript: string;
}

export interface HealthInfo {
  status: string;
  mode: string;
  whisper_ready: boolean;
  llm_key_configured: boolean;
  public_patient_url?: string;
}

export interface LocalizedMed {
  name: string;
  strength: string | null;
  morning: number;
  afternoon: number;
  night: number;
  meal_timing: string;
  meal_label: string;
  duration_days: number | null;
  duration_label: string;
  as_needed: boolean;
  as_needed_reason: string | null;
  instruction: string;
}

export interface ApproveResponse {
  prescription_id: string;
  rx_id?: string;
  language: string;
  language_label: string;
  approved: boolean;
  patient_script_local: string;
  localized_card: {
    patient_name: string | null;
    language: string;
    language_label: string;
    intro: string;
    medications: LocalizedMed[];
    red_flag_text: string | null;
    lines: string[];
    daily_medicines?: string[];
    sos_medicines?: string[];
    general_instructions?: string[];
    sections?: Array<{ id: string; title: string; lines: string[] }>;
  };
  audio_url: string | null;
  mode: string;
}

export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function readError(response: Response): Promise<string> {
  try {
    const body = await response.json();
    if (typeof body?.detail === 'string') return body.detail;
    if (body?.detail?.message) return body.detail.message;
    return JSON.stringify(body.detail ?? body);
  } catch {
    return response.statusText;
  }
}

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!response.ok) throw new ApiError(await readError(response), response.status);
  return (await response.json()) as T;
}

export function getHealth() {
  return json<HealthInfo>('/api/health');
}

export function getPresets() {
  return json<ApiPreset[]>('/api/presets');
}

export function parseTranscript(transcript: string, language = 'hi') {
  return json<ApiParseResponse>('/api/parse', {
    method: 'POST',
    body: JSON.stringify({ transcript, language }),
  });
}

export interface DrugSearchHit {
  name: string;
  generic_composition: string | null;
  default_strength: string | null;
}

export async function searchDrugs(query: string, limit = 8): Promise<DrugSearchHit[]> {
  const params = new URLSearchParams({ q: query, limit: String(limit) });
  const response = await fetch(`${BASE}/api/drugs/search?${params}`);
  if (!response.ok) return [];
  return (await response.json()) as DrugSearchHit[];
}

export async function transcribeAudio(blob: Blob, filename: string, language?: string) {
  const form = new FormData();
  form.append('audio', blob, filename);
  if (language) form.append('language', language);
  const response = await fetch(`${BASE}/api/transcribe`, { method: 'POST', body: form });
  if (!response.ok) throw new ApiError(await readError(response), response.status);
  return (await response.json()) as ApiParseResponse;
}

export interface ApprovePayload {
  patient_name: string | null;
  language: string;
  medications: Array<{
    name: string;
    strength: string | null;
    morning: number;
    afternoon: number;
    night: number;
    as_needed: boolean;
    as_needed_reason: string | null;
    meal_timing: string;
    duration_days: number | null;
    form?: string | null;
    quantity?: number;
  }>;
  red_flag_symptom: string | null;
  red_flag_codes?: string[];
  general_instructions?: string[];
}

export function approvePrescription(payload: ApprovePayload) {
  return json<ApproveResponse>('/api/approve', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export interface SavedPrescription {
  rx_id: string;
  prescription_id: string;
  language: string;
  language_label: string;
  patient_name: string | null;
  patient_script_local: string;
  audio_url: string | null;
  localized_card: {
    patient_name: string | null;
    language: string;
    language_label: string;
    intro: string;
    lines: string[];
    daily_medicines?: string[];
    sos_medicines?: string[];
    general_instructions?: string[];
    red_flag_text: string | null;
    sections?: Array<{ id: string; title: string; lines: string[] }>;
  };
  medications: Array<{
    name: string;
    strength: string | null;
    morning: number;
    afternoon: number;
    night: number;
    as_needed: boolean;
    as_needed_reason: string | null;
    meal_timing: string;
    duration_days: number | null;
  }>;
  general_instructions: string[];
  red_flag_symptom: string | null;
}

export function getPrescription(rxId: string, lang?: string) {
  const qs = lang ? `?lang=${encodeURIComponent(lang)}` : '';
  return json<SavedPrescription>(`/api/prescriptions/${encodeURIComponent(rxId)}${qs}`);
}

export function renderCard(payload: ApprovePayload & { rx_id?: string }) {
  return json<SavedPrescription>('/api/render-card', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
