import type {
  ConsultationRecord,
  Medication,
  ParsePrescriptionRequest,
  PatientGuide,
  Prescription,
  ShareLinkResponse,
} from '../types/prescription';

export interface PrescriptionService {
  listConsultations(): Promise<ConsultationRecord[]>;
  getPrescription(id: string): Promise<Prescription | null>;
  parseTranscript(payload: ParsePrescriptionRequest): Promise<Prescription>;
  updateMedications(id: string, medications: Medication[]): Promise<Prescription | null>;
  approvePrescription(id: string): Promise<Prescription | null>;
  getPatientGuide(id: string): Promise<PatientGuide | null>;
  createShareLink(id: string): Promise<ShareLinkResponse>;
}
