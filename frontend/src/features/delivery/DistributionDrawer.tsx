import { Code, Eye, MessageSquare, Printer } from 'lucide-react';
import { useState } from 'react';
import { Modal } from '../../components/shared/Modal';
import type { Prescription, SupportedLanguage } from '../../types/prescription';
import { PrintPreview } from './PrintPreview';

interface DistributionDrawerProps {
  prescription: Prescription;
  language: SupportedLanguage;
}

function mealPhrase(value: string): string {
  if (value === 'AFTER_FOOD') return 'after food';
  if (value === 'BEFORE_FOOD') return 'before food';
  if (value === 'EMPTY_STOMACH') return 'on an empty stomach';
  if (value === 'IRRESPECTIVE_OF_FOOD') return 'with or without food';
  return value.toLowerCase().replaceAll('_', ' ');
}

function whatsAppSummary(prescription: Prescription): string {
  const rxId = prescription.approval?.demo_hash || prescription.id;
  const link = `${window.location.origin}/rx/${rxId}`;
  const daily = prescription.medications.filter((med) => !med.as_needed);
  const sos = prescription.medications.filter((med) => med.as_needed);
  const line = (med: Prescription['medications'][number]) => {
    const slots = `${med.schedule.morning ? 1 : 0}-${med.schedule.afternoon ? 1 : 0}-${med.schedule.night ? 1 : 0}`;
    const days = med.duration_days ? `${med.duration_days} days` : 'as advised';
    return `• ${med.drug_name} ${med.strength ?? ''} — ${slots}, ${mealPhrase(med.meal_relation)}, ${days}`.replace(/\s+/g, ' ').trim();
  };
  const general = prescription.general_instructions ?? [];
  const warning = prescription.red_flag_text || prescription.red_flag_symptom || prescription.red_flags.join('. ');
  return [
    `DawaVaani medicine guide${prescription.patient_name ? ` for ${prescription.patient_name}` : ''}`,
    '',
    'Daily medicines',
    ...(daily.length ? daily.map(line) : ['• None']),
    '',
    'SOS medicines',
    ...(sos.length
      ? sos.map((med) => `• ${med.drug_name} ${med.strength ?? ''} — only when ${med.as_needed_reason || 'needed'}`.replace(/\s+/g, ' ').trim())
      : ['• None']),
    '',
    'General instructions',
    ...(general.length ? general.map((item) => `• ${item}`) : ['• None']),
    '',
    'Red-flag warning',
    warning || 'Come back to the clinic if symptoms get worse.',
    '',
    link,
  ].join('\n');
}

export function DistributionDrawer({ prescription, language }: DistributionDrawerProps) {
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);
  const [whatsAppModal, setWhatsAppModal] = useState(false);
  const [fhirModal, setFhirModal] = useState(false);
  const [mobile, setMobile] = useState('');

  const sendWhatsApp = () => {
    const digits = mobile.replace(/\D/g, '');
    const text = encodeURIComponent(whatsAppSummary(prescription));
    const url = digits.length === 10 ? `https://wa.me/91${digits}?text=${text}` : `https://wa.me/?text=${text}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handlePrint = () => {
    window.print();
  };

  const fhirPayload = {
    resourceType: 'Bundle',
    type: 'document',
    id: `fhir-${prescription.id}`,
    meta: {
      profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/PrescriptionRecord'],
      note: 'ILLUSTRATIVE EXPORT PREVIEW ONLY — NOT CERTIFIED ABDM INTEGRATION',
      lastUpdated: new Date().toISOString(),
    },
    entry: prescription.medications.map((m) => ({
      resource: {
        resourceType: 'MedicationRequest',
        id: m.id,
        status: prescription.status === 'VERIFIED' ? 'active' : 'draft',
        intent: 'order',
        medicationCodeableConcept: {
          text: `${m.drug_name} ${m.strength ?? ''}`.trim(),
        },
        dosageInstruction: [
          {
            timing: {
              code: {
                text: `${m.schedule.morning ? '1' : '0'}-${m.schedule.afternoon ? '1' : '0'}-${m.schedule.night ? '1' : '0'}`,
              },
            },
            asNeededBoolean: false,
            additionalInstruction: [{ text: m.meal_relation }],
          },
        ],
      },
    })),
  };

  return (
    <>
      <div className="rounded-2xl border border-[#E3E9E3] bg-white p-5 space-y-3 no-print shadow-[0_1px_2px_rgba(18,59,54,0.04)]">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#74827B]">
          Distribution Actions
        </h2>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={mobile}
            onChange={(event) => setMobile(event.target.value.replace(/\D/g, '').slice(0, 10))}
            placeholder="Patient mobile (optional)"
            className="flex-1 rounded-xl border border-[#E3E9E3] bg-[#F7F7F2] px-3 py-2.5 text-sm text-[#123B36] outline-none focus:border-[#0D9488]"
          />
          <button
            type="button"
            onClick={sendWhatsApp}
            className="rounded-xl bg-[#128C7E] hover:bg-[#075E54] text-white px-4 py-2.5 text-xs font-semibold cursor-pointer"
          >
            Send on WhatsApp
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => setPrintPreviewOpen(true)}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#E3E9E3] bg-[#F7F7F2] hover:bg-[#E9F0EB] text-[#123B36] p-3 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Eye className="h-4 w-4 text-[#0D9488]" />
            <span>Print Preview</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#0D9488]/40 bg-[#E5F2EE]/50 hover:bg-[#E5F2EE] text-[#123B36] p-3 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Printer className="h-4 w-4 text-[#0D9488]" />
            <span>Print Slip</span>
          </button>

          <button
            type="button"
            onClick={() => setWhatsAppModal(true)}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#E3E9E3] bg-[#F7F7F2] hover:bg-[#E9F0EB] text-[#123B36] p-3 text-xs font-semibold transition-colors cursor-pointer"
          >
            <MessageSquare className="h-4 w-4 text-[#21845A]" />
            <span>WhatsApp Preview</span>
          </button>

          <button
            type="button"
            onClick={() => setFhirModal(true)}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#E3E9E3] bg-[#F7F7F2] hover:bg-[#E9F0EB] text-[#123B36] p-3 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Code className="h-4 w-4 text-[#123B36]" />
            <span>FHIR JSON Preview</span>
          </button>
        </div>
      </div>

      {/* Print Preview Modal */}
      <PrintPreview
        open={printPreviewOpen}
        onClose={() => setPrintPreviewOpen(false)}
        prescription={prescription}
        language={language}
      />

      {/* WhatsApp Modal */}
      <Modal
        open={whatsAppModal}
        onClose={() => setWhatsAppModal(false)}
        title="WhatsApp Patient Instruction Preview"
      >
        <div className="space-y-4 text-xs">
          <div className="rounded-xl bg-[#D99A3D]/10 border border-[#D99A3D]/30 p-3 text-[#9A6719]">
            <p className="font-semibold">Provider Integration Not Connected</p>
            <p className="text-[11px] mt-0.5 leading-relaxed">
              This is a UI preview only. The actual WhatsApp Business provider is not connected, and no real message has been sent.
            </p>
          </div>

          <div className="rounded-2xl bg-[#ECE5DD] p-4 font-sans text-xs text-[#111B21] max-w-sm mx-auto shadow-inner space-y-2">
            <div className="bg-white rounded-xl p-3 shadow-xs space-y-1.5">
              <p className="font-bold text-[#123B36]">
                DawaVaani Clinic Guide{' '}
                {prescription.status !== 'VERIFIED' && '(PREVIEW ONLY)'}
              </p>
              <p>Namaste! Here are your synthetic demo instructions:</p>
              <p className="font-semibold">Daily medicines</p>
              <ul className="list-disc pl-4 space-y-1">
                {prescription.medications.filter((m) => !m.as_needed).map((m) => (
                  <li key={m.id}>
                    <strong>
                      {m.drug_name} {m.strength}
                    </strong>
                    : {m.dose_per_intake ?? '?'} {(m.form ?? 'unit').toLowerCase()}(s), {m.meal_relation}
                    {m.duration_days ? `, ${m.duration_days} days` : ''}
                  </li>
                ))}
              </ul>
              {prescription.medications.some((m) => m.as_needed) && (
                <>
                  <p className="font-semibold">Only when needed (not daily)</p>
                  <ul className="list-disc pl-4 space-y-1">
                    {prescription.medications.filter((m) => m.as_needed).map((m) => (
                      <li key={m.id}>
                        <strong>
                          {m.drug_name} {m.strength}
                        </strong>
                        : ONLY when {m.as_needed_reason || 'needed'}, {m.meal_relation}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {(prescription.general_instructions ?? []).length > 0 && (
                <>
                  <p className="font-semibold">General instructions</p>
                  <ul className="list-disc pl-4 space-y-1">
                    {(prescription.general_instructions ?? []).map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </>
              )}
              {(prescription.red_flag_text || prescription.red_flag_symptom || prescription.red_flags.length > 0) && (
                <p className="rounded-lg bg-[#DC5252]/10 px-2 py-1.5 font-semibold text-[#DC5252]">
                  Warning: {prescription.red_flag_text || prescription.red_flag_symptom || prescription.red_flags.join('. ')}
                </p>
              )}
              <p className="text-[10px] text-[#0D9488] font-semibold pt-1">
                Listen to audio guide: {window.location.origin}/patient/{prescription.id}
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => setWhatsAppModal(false)}
              className="rounded-xl bg-[#123B36] text-white px-4 py-2 font-semibold cursor-pointer"
            >
              Close Preview
            </button>
          </div>
        </div>
      </Modal>

      {/* FHIR JSON Modal */}
      <Modal
        open={fhirModal}
        onClose={() => setFhirModal(false)}
        title="FHIR R4 Bundle (Illustrative Export Preview)"
        wide
      >
        <div className="space-y-3 text-xs">
          <div className="rounded-xl bg-[#F7F7F2] border border-[#E3E9E3] p-3 text-[#74827B]">
            <strong className="text-[#123B36]">Illustrative Export Preview Only:</strong> This sample JSON illustrates a future FHIR R4 structure and is not a certified ABDM integration.
          </div>
          <pre className="rounded-xl bg-[#123B36] text-[#E5F2EE] p-4 text-[11px] font-mono overflow-x-auto max-h-96">
            {JSON.stringify(fhirPayload, null, 2)}
          </pre>
        </div>
      </Modal>
    </>
  );
}
