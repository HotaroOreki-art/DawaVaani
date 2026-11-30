import type { ApprovePayload } from './dawavaaniApi';
import { toApprovePayload } from './mapParsed';
import type { Prescription, SupportedLanguage } from '../types/prescription';

const DEFAULT_PUBLIC_URL = 'https://140-245-206-98.sslip.io';

const MEAL_TO_CODE: Record<string, string> = {
  AFTER_FOOD: 'A',
  BEFORE_FOOD: 'B',
  EMPTY_STOMACH: 'E',
  IRRESPECTIVE_OF_FOOD: 'I',
  UNKNOWN: 'U',
};

const CODE_TO_MEAL: Record<string, string> = {
  A: 'AFTER_FOOD',
  B: 'BEFORE_FOOD',
  E: 'EMPTY_STOMACH',
  I: 'IRRESPECTIVE_OF_FOOD',
  U: 'UNKNOWN',
};

type CompactMed = [
  string, // name
  string, // strength
  number, // morning
  number, // afternoon
  number, // night
  number, // as_needed (0/1)
  string, // as_needed_reason
  string, // meal code
  number, // duration_days
];

interface CompactCard {
  p?: string; // patient_name
  l: string; // language
  m: CompactMed[]; // medications
  g?: string[]; // general_instructions
  r?: string; // red_flag_symptom
  c?: string[]; // red_flag_codes
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeSharePayload(prescription: Prescription, language: SupportedLanguage): string {
  const payload = toApprovePayload(prescription, language);
  const compact: CompactCard = {
    l: payload.language,
    m: payload.medications.map((med) => [
      med.name,
      med.strength ?? '',
      med.morning,
      med.afternoon,
      med.night,
      med.as_needed ? 1 : 0,
      med.as_needed_reason ?? '',
      MEAL_TO_CODE[med.meal_timing] ?? 'U',
      med.duration_days ?? 0,
    ]),
  };
  if (payload.patient_name) compact.p = payload.patient_name;
  if (payload.general_instructions && payload.general_instructions.length > 0) {
    compact.g = payload.general_instructions;
  }
  if (payload.red_flag_symptom) compact.r = payload.red_flag_symptom;
  if (payload.red_flag_codes && payload.red_flag_codes.length > 0) {
    compact.c = payload.red_flag_codes;
  }
  return toBase64Url(JSON.stringify(compact));
}

export function decodeSharePayload(hash: string): ApprovePayload | null {
  const raw = hash.replace(/^#/, '');
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  const token = params.get('d');
  if (!token) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(token)) as CompactCard;
    if (!parsed || !Array.isArray(parsed.m) || parsed.m.length === 0) return null;
    return {
      patient_name: parsed.p || null,
      language: parsed.l || 'en',
      general_instructions: Array.isArray(parsed.g) ? parsed.g : [],
      red_flag_symptom: parsed.r || null,
      red_flag_codes: Array.isArray(parsed.c) ? parsed.c : [],
      medications: parsed.m.map((tuple) => ({
        name: String(tuple[0] ?? '').trim() || 'Medicine',
        strength: tuple[1] ? String(tuple[1]) : null,
        morning: Number(tuple[2] ?? 0) || 0,
        afternoon: Number(tuple[3] ?? 0) || 0,
        night: Number(tuple[4] ?? 0) || 0,
        as_needed: Boolean(tuple[5]),
        as_needed_reason: tuple[6] ? String(tuple[6]) : null,
        meal_timing: CODE_TO_MEAL[String(tuple[7] ?? 'U')] ?? 'UNKNOWN',
        duration_days: Number(tuple[8] ?? 0) > 0 ? Number(tuple[8]) : null,
      })),
    };
  } catch {
    return null;
  }
}

export function isLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host === '::1' || host === '[::1]';
}

export function buildPatientUrls(
  prescription: Prescription,
  language: SupportedLanguage,
  rxId: string,
  publicPatientUrl?: string | null
): { phoneUrl: string; localUrl: string; phoneHost: string; usesPublicHost: boolean } {
  const encoded = encodeSharePayload(prescription, language);
  const pathWithHash = `/rx/${encodeURIComponent(rxId)}#d=${encoded}`;
  const currentOrigin = window.location.origin.replace(/\/$/, '');
  const localUrl = `${currentOrigin}${pathWithHash}`;

  const configured = (publicPatientUrl ?? import.meta.env.VITE_PUBLIC_PATIENT_URL ?? DEFAULT_PUBLIC_URL)
    .trim()
    .replace(/\/$/, '');

  const onLocal = isLocalHost(window.location.hostname);
  const phoneOrigin = onLocal && configured ? configured : currentOrigin;
  const phoneUrl = `${phoneOrigin}${pathWithHash}`;

  let phoneHost = phoneOrigin;
  try {
    phoneHost = new URL(phoneOrigin).host;
  } catch {
    /* keep raw origin */
  }

  return {
    phoneUrl,
    localUrl,
    phoneHost,
    usesPublicHost: phoneOrigin !== currentOrigin,
  };
}
