import { Printer } from 'lucide-react';
import { Modal } from '../../components/shared/Modal';
import type { Prescription, SupportedLanguage } from '../../types/prescription';
import { VisualDosingCard } from './VisualDosingCard';

interface PrintPreviewProps {
  open: boolean;
  onClose: () => void;
  prescription: Prescription;
  language: SupportedLanguage;
}

export function PrintPreview({
  open,
  onClose,
  prescription,
  language,
}: PrintPreviewProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Printable Patient Instruction Card (A4 Preview)"
      wide
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F7F7F2] p-3 border border-[#E3E9E3] no-print">
          <p className="text-xs text-[#74827B]">
            Print styles automatically hide navigation chrome and optimize spacing for clinic counter handouts.
          </p>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] hover:bg-[#0B7F75] text-white px-4 py-2 text-xs font-semibold shadow-xs cursor-pointer shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Card Now</span>
          </button>
        </div>

        <VisualDosingCard
          medications={prescription.medications}
          language={language}
          prescriptionId={prescription.id}
          status={prescription.status}
          redFlags={prescription.red_flags}
          localizedEmergency={prescription.target_language === language ? prescription.red_flag_text : null}
          generalInstructions={prescription.general_instructions ?? []}
        />
      </div>
    </Modal>
  );
}
