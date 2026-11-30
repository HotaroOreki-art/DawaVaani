import { Check, Copy, ExternalLink, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';

interface QRPreviewProps {
  prescriptionId: string;
}

export function QRPreview({ prescriptionId }: QRPreviewProps) {
  const [copied, setCopied] = useState(false);

  const patientUrl = `${window.location.origin}/rx/${prescriptionId}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(patientUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="rounded-2xl border border-[#E3E9E3] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(18,59,54,0.04)]">
      <div className="flex items-center justify-between pb-3 border-b border-[#E3E9E3]">
        <div className="flex items-center gap-2">
          <QrCode className="h-4 w-4 text-[#0D9488]" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#123B36]">
            Patient QR Access
          </h2>
        </div>
        <span className="text-[10px] font-medium text-[#98A49D]">
          Instant Mobile Link
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-5">
        <div className="p-3 rounded-2xl border border-[#E3E9E3] bg-white shadow-xs shrink-0">
          <QRCodeSVG
            value={patientUrl}
            size={130}
            level="M"
            fgColor="#123B36"
            bgColor="#FFFFFF"
          />
        </div>

        <div className="space-y-3 flex-1 text-center sm:text-left">
          <div>
            <p className="text-xs font-semibold text-[#123B36]">
              Scan to open on smartphone
            </p>
            <p className="text-[11px] text-[#74827B] mt-0.5 leading-relaxed">
              Family members or patients scan this code to listen to audio guidance and view daily schedules.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <button
              type="button"
              onClick={() => window.open(patientUrl, '_blank', 'noopener,noreferrer')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] hover:bg-[#0B7F75] text-white px-3.5 py-2 text-xs font-semibold shadow-xs transition-colors cursor-pointer no-print"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open Patient Card ↗</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E3E9E3] bg-[#F7F7F2] hover:bg-[#E9F0EB] text-[#123B36] px-3 py-2 text-xs font-medium transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#21845A]" />
                  <span className="text-[#21845A]">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
