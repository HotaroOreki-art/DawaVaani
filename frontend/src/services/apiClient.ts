/**
 * API client for future FastAPI backend integration.
 * Currently unused — all data flows through useDemoStore with synthetic fixtures.
 * When the backend is ready, components will call these functions via prescriptionService.
 */
import type {
  HealthResponse,
  ParsePrescriptionRequest,
  PatientGuide,
  Prescription,
  ShareLinkResponse,
} from '../types/prescription';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;
  constructor(msg: string, status: number, details?: unknown) {
    super(msg);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`${BASE}${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } });
  if (!r.ok) {
    let body: unknown;
    try { body = await r.json(); } catch { body = await r.text().catch(() => undefined); }
    throw new ApiError(`API ${r.status} ${r.statusText}`, r.status, body);
  }
  return (await r.json()) as T;
}

export const api = {
  checkHealth: () => req<HealthResponse>('/api/health'),
  parsePrescription: (p: ParsePrescriptionRequest) => req<Prescription>('/api/prescriptions/parse', { method: 'POST', body: JSON.stringify(p) }),
  getPrescription: (id: string) => req<Prescription>(`/api/prescriptions/${encodeURIComponent(id)}`),
  updatePrescription: (id: string, p: Partial<Prescription>) => req<Prescription>(`/api/prescriptions/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(p) }),
  approvePrescription: (id: string) => req<Prescription>(`/api/prescriptions/${encodeURIComponent(id)}/approve`, { method: 'POST' }),
  getPatientGuide: (id: string) => req<PatientGuide>(`/api/prescriptions/${encodeURIComponent(id)}/guide`),
  createShareLink: (id: string) => req<ShareLinkResponse>(`/api/prescriptions/${encodeURIComponent(id)}/share`, { method: 'POST' }),
  getPatientPrescription: (token: string) => req<PatientGuide>(`/api/patient/${encodeURIComponent(token)}`),
  exportFHIR: (id: string) => req<Record<string, unknown>>(`/api/prescriptions/${encodeURIComponent(id)}/fhir`),
};
