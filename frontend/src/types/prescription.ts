// ─── Workflow ────────────────────────────────────────────────
export type WorkflowStageId = 'CAPTURE' | 'REVIEW' | 'DELIVER';

// ─── Prescription Status ────────────────────────────────────
export type PrescriptionStatus = 'DRAFT' | 'REVIEWING' | 'VERIFIED';

// ─── Meal Relation ──────────────────────────────────────────
export type MealRelation = 'BEFORE_FOOD' | 'AFTER_FOOD' | 'EMPTY_STOMACH' | 'IRRESPECTIVE_OF_FOOD' | 'UNKNOWN';

// ─── Supported Languages ───────────────────────────────────
export type SupportedLanguage = 'en' | 'hi' | 'kn' | 'mr' | 'ta';

export const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  en: 'English',
  hi: 'Hindi',
  kn: 'Kannada',
  mr: 'Marathi',
  ta: 'Tamil',
};

export const LANGUAGE_NATIVE: Record<SupportedLanguage, string> = {
  en: 'English',
  hi: 'हिन्दी',
  kn: 'ಕನ್ನಡ',
  mr: 'मराठी',
  ta: 'தமிழ்',
};

// ─── Medication ─────────────────────────────────────────────
export interface MedicationSchedule {
  morning: boolean;
  afternoon: boolean;
  night: boolean;
}

export interface Medication {
  id: string;
  drug_name: string;
  strength: string | null;
  form: string | null;
  dose_per_intake: number | null;
  schedule: MedicationSchedule;
  meal_relation: MealRelation;
  duration_days: number | null;
  warnings: string[];
  morning_qty?: number;
  afternoon_qty?: number;
  night_qty?: number;
  as_needed?: boolean;
  as_needed_reason?: string | null;
  confidence?: number;
  missing_fields?: string[];
  lasa_warning?: string | null;
  lasa_confirmed?: boolean;
  generic_composition?: string | null;
  verified_in_indian_db?: boolean;
  suggested_match?: string | null;
  suggested_composition?: string | null;
  suggestions?: string[];
  suggestion_confirmed?: boolean;
  localized_instruction?: string | null;
}

// ─── Approval ───────────────────────────────────────────────
export interface ApprovalRecord {
  approved_at: string;
  approved_by: string;
  demo_hash: string;
  is_demo: true;
}

// ─── Prescription ───────────────────────────────────────────
export interface Prescription {
  id: string;
  status: PrescriptionStatus;
  source_transcript: string;
  source_language: string;
  target_language: SupportedLanguage;
  medications: Medication[];
  warnings: string[];
  red_flags: string[];
  approval?: ApprovalRecord;
  created_at: string;
  patient_name?: string | null;
  language_code?: string;
  red_flag_symptom?: string | null;
  red_flag_codes?: string[];
  general_instructions?: string[];
  requires_doctor_confirmation?: boolean;
  overall_confidence?: number;
  mode?: string;
  audio_url?: string | null;
  patient_script_local?: string | null;
  guide_lines?: string[];
  localized_general_instructions?: string[];
  red_flag_text?: string | null;
  parsed_transcript?: string;
  corrections_applied?: string[];
}

// ─── Demo Scenario ──────────────────────────────────────────
export interface DemoScenario {
  id: string;
  title: string;
  subtitle: string;
  language: string;
  languageSymbol: string;
  shortDescription: string;
  syntheticTranscript: string;
  medications: Medication[];
  warnings: string[];
  red_flags: string[];
  status: 'SYNTHETIC DEMO DATA';
}

// ─── Consultation Record ────────────────────────────────────
export interface ConsultationRecord {
  id: string;
  scenarioId: string;
  title: string;
  language: string;
  status: PrescriptionStatus;
  date: string;
  prescription: Prescription;
}

// ─── API Contracts (future backend) ─────────────────────────
export interface ParsePrescriptionRequest {
  source_transcript: string;
  source_language: string;
  target_language?: string;
}

export interface PatientGuide {
  prescription_id: string;
  status: PrescriptionStatus;
  target_language: string;
  audio_url: string | null;
  medications: Medication[];
  warnings: string[];
  red_flags: string[];
}

export interface ShareLinkResponse {
  share_token: string;
  share_url: string;
  expires_at: string | null;
}

export interface HealthResponse {
  status: string;
  version?: string;
}
