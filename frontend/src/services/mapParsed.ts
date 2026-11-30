import type { ApiParseResponse, ApiPreset, ApprovePayload, ApproveResponse } from './dawavaaniApi';
import type {
  ConsultationRecord,
  MealRelation,
  Medication,
  Prescription,
  SupportedLanguage,
} from '../types/prescription';

const MEALS: MealRelation[] = ['BEFORE_FOOD', 'AFTER_FOOD', 'EMPTY_STOMACH', 'IRRESPECTIVE_OF_FOOD', 'UNKNOWN'];

const LANG_LABEL: Record<string, string> = {
  hi: 'Hindi + English',
  kn: 'Kannada + English',
  mr: 'Marathi',
  ta: 'Tamil',
  en: 'English',
};

export function asMeal(value: string | null | undefined): MealRelation {
  if (value === 'ANYTIME') return 'IRRESPECTIVE_OF_FOOD';
  if (value && MEALS.includes(value as MealRelation)) return value as MealRelation;
  return 'UNKNOWN';
}

export function recomputeSafety(med: Medication): Medication {
  const missing: string[] = [];
  if ((med.confidence ?? 1) < 0.85) missing.push('name');
  if (!med.as_needed) {
    if (!med.duration_days || med.duration_days <= 0) missing.push('duration_days');
    if (!med.schedule.morning && !med.schedule.afternoon && !med.schedule.night) missing.push('schedule');
  }
  return { ...med, missing_fields: missing };
}

export function isSafetyLocked(medications: Medication[]): boolean {
  if (medications.length === 0) return true;
  return medications.some(
    (med) => (med.missing_fields?.length ?? 0) > 0 || (!!med.lasa_warning && !med.lasa_confirmed)
  );
}

export function lockReason(medications: Medication[]): string | null {
  if (medications.length === 0) return 'Parse a consultation before approval.';
  const missing = medications.find((med) => (med.missing_fields?.length ?? 0) > 0);
  if (missing) {
    return `${missing.drug_name || 'A medicine'} still needs ${missing.missing_fields?.join(', ')}.`;
  }
  const lasa = medications.find((med) => med.lasa_warning && !med.lasa_confirmed);
  if (lasa) return `${lasa.drug_name} is a look-alike medicine. Confirm it before approval.`;
  return null;
}

function toMedication(raw: ApiParseResponse['medications'][number]): Medication {
  return recomputeSafety({
    id: raw.id,
    drug_name: raw.name,
    strength: raw.strength,
    form: 'Tablet',
    dose_per_intake: 1,
    schedule: {
      morning: raw.morning > 0,
      afternoon: raw.afternoon > 0,
      night: raw.night > 0,
    },
    meal_relation: asMeal(raw.meal_timing),
    duration_days: raw.duration_days,
    warnings: raw.lasa_warning ? [raw.lasa_warning] : [],
    morning_qty: raw.morning,
    afternoon_qty: raw.afternoon,
    night_qty: raw.night,
    as_needed: raw.as_needed,
    as_needed_reason: raw.as_needed_reason,
    confidence: raw.confidence,
    missing_fields: raw.missing_fields,
    lasa_warning: raw.lasa_warning,
    lasa_confirmed: false,
    generic_composition: raw.generic_composition ?? null,
    verified_in_indian_db: raw.verified_in_indian_db ?? false,
    suggested_match: raw.suggested_match ?? null,
    suggested_composition: raw.suggested_composition ?? null,
    suggestions: raw.suggestions ?? [],
    suggestion_confirmed: false,
  });
}

export function consultationFromParse(
  parsed: ApiParseResponse,
  preset?: Pick<ApiPreset, 'id' | 'title' | 'language'> | null
): ConsultationRecord {
  const now = new Date().toISOString();
  const id = preset ? `rx_${preset.id}` : `rx_voice_${Date.now().toString(36)}`;
  const languageCode = parsed.language || preset?.language || 'hi';
  const prescription: Prescription = {
    id,
    status: parsed.medications.length ? 'REVIEWING' : 'DRAFT',
    source_transcript: parsed.transcript,
    parsed_transcript: parsed.transcript,
    source_language: LANG_LABEL[languageCode] ?? languageCode,
    language_code: languageCode,
    target_language: (['en', 'hi', 'kn', 'mr', 'ta'].includes(languageCode) ? languageCode : 'hi') as SupportedLanguage,
    medications: parsed.medications.map(toMedication),
    warnings: parsed.warnings,
    red_flags: parsed.red_flag_symptom ? [parsed.red_flag_symptom] : [],
    patient_name: parsed.patient_name,
    red_flag_symptom: parsed.red_flag_symptom,
    red_flag_codes: parsed.red_flag_codes ?? [],
    general_instructions: parsed.general_instructions ?? [],
    requires_doctor_confirmation: parsed.requires_doctor_confirmation,
    overall_confidence: parsed.overall_confidence,
    mode: parsed.mode,
    corrections_applied: parsed.corrections_applied ?? [],
    created_at: now,
  };
  return {
    id,
    scenarioId: preset?.id ?? 'voice',
    title: preset?.title ?? parsed.patient_name ?? 'Voice consultation',
    language: prescription.source_language,
    status: prescription.status,
    date: now,
    prescription,
  };
}

export function toApprovePayload(prescription: Prescription, language: SupportedLanguage): ApprovePayload {
  return {
    patient_name: prescription.patient_name ?? null,
    language,
    red_flag_symptom: prescription.red_flag_symptom ?? prescription.red_flags[0] ?? null,
    red_flag_codes: prescription.red_flag_codes ?? [],
    general_instructions: prescription.general_instructions ?? [],
    medications: prescription.medications.map((med) => ({
      name: med.drug_name,
      strength: med.strength,
      morning: med.schedule.morning ? med.morning_qty || 1 : 0,
      afternoon: med.schedule.afternoon ? med.afternoon_qty || 1 : 0,
      night: med.schedule.night ? med.night_qty || 1 : 0,
      as_needed: !!med.as_needed,
      as_needed_reason: med.as_needed_reason ?? null,
      meal_timing: med.meal_relation,
      form: med.form,
      quantity: med.dose_per_intake || 1,
      duration_days: med.duration_days,
    })),
  };
}

export function applyGuideToPrescription(prescription: Prescription, guide: ApproveResponse): Prescription {
  const language = (['en', 'hi', 'kn', 'mr', 'ta'].includes(guide.language) ? guide.language : 'en') as SupportedLanguage;
  return {
    ...prescription,
    status: 'VERIFIED',
    target_language: language,
    audio_url: guide.audio_url,
    patient_script_local: guide.patient_script_local,
    guide_lines: guide.localized_card.lines,
    localized_general_instructions: guide.localized_card.general_instructions ?? [],
    red_flag_text: guide.localized_card.red_flag_text,
    medications: prescription.medications.map((med, index) => ({
      ...med,
      localized_instruction: guide.localized_card.medications[index]?.instruction ?? med.localized_instruction ?? null,
    })),
    approval: {
      approved_at: new Date().toISOString(),
      approved_by: prescription.approval?.approved_by ?? 'Attending clinician',
      demo_hash: guide.rx_id || guide.prescription_id,
      is_demo: true,
    },
  };
}
