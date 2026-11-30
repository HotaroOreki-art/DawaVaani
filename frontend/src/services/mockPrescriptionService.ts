import { DEMO_SCENARIOS } from '../data/demoScenarios';
import { createConsultationFromScenario } from '../hooks/useDemoStore';
import type {
  ConsultationRecord,
  Medication,
  ParsePrescriptionRequest,
  PatientGuide,
  Prescription,
  ShareLinkResponse,
} from '../types/prescription';
import type { PrescriptionService } from './prescriptionService';

/**
 * Local synthetic implementation of PrescriptionService.
 * Keeps all prototype workflows functional without a live FastAPI backend.
 */
class MockPrescriptionService implements PrescriptionService {
  private records: ConsultationRecord[];

  constructor() {
    const initial = createConsultationFromScenario('hinglish-consultation');
    this.records = initial ? [initial] : [];
  }

  async listConsultations(): Promise<ConsultationRecord[]> {
    return [...this.records];
  }

  async getPrescription(id: string): Promise<Prescription | null> {
    return this.records.find((r) => r.id === id)?.prescription ?? null;
  }

  async parseTranscript(payload: ParsePrescriptionRequest): Promise<Prescription> {
    const matched =
      DEMO_SCENARIOS.find((s) =>
        s.language.toLowerCase().includes(payload.source_language.toLowerCase())
      ) ?? DEMO_SCENARIOS[0];

    const record = createConsultationFromScenario(matched.id)!;
    record.prescription.source_transcript = payload.source_transcript;
    this.records = [record, ...this.records];
    return record.prescription;
  }

  async updateMedications(
    id: string,
    medications: Medication[]
  ): Promise<Prescription | null> {
    const target = this.records.find((r) => r.id === id);
    if (!target) return null;
    target.prescription = { ...target.prescription, medications };
    return target.prescription;
  }

  async approvePrescription(id: string): Promise<Prescription | null> {
    const target = this.records.find((r) => r.id === id);
    if (!target) return null;
    target.status = 'VERIFIED';
    target.prescription = {
      ...target.prescription,
      status: 'VERIFIED',
      approval: {
        approved_at: new Date().toISOString(),
        approved_by: 'Demo Clinician (Dr. Sample)',
        demo_hash: `DEMO_${Math.abs(id.length * 7919).toString(16).toUpperCase()}`,
        is_demo: true,
      },
    };
    return target.prescription;
  }

  async getPatientGuide(id: string): Promise<PatientGuide | null> {
    const rx = await this.getPrescription(id);
    if (!rx) return null;
    return {
      prescription_id: rx.id,
      status: rx.status,
      target_language: rx.target_language,
      audio_url: null,
      medications: rx.medications,
      warnings: rx.warnings,
      red_flags: rx.red_flags,
    };
  }

  async createShareLink(id: string): Promise<ShareLinkResponse> {
    return {
      share_token: id,
      share_url: `${window.location.origin}/patient/${id}`,
      expires_at: null,
    };
  }
}

export const mockPrescriptionService = new MockPrescriptionService();
