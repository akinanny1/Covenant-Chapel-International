
"use client";

import { useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";

type Props = {
  registrationCode: string;
  participantName: string;
};

export default function RegistrationQRCode({
  registrationCode,
  participantName,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  function downloadQRCode() {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const link = document.createElement("a");

    link.download = `COVENANT CHAPEL INTERNATIONAL (CCI)-${registrationCode}-QR.png`;
    link.href = canvas.toDataURL("image/png");

    link.click();
  }

  return (
    <section className="mt-7 rounded-3xl border border-[#D5B56A]/20 bg-[#1C1420] p-6 sm:p-8">
      <div className="text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#D5B56A]">
          COVENANT CHAPEL INTERNATIONAL (CCI) Participant Verification
        </p>

        <h2 className="mt-3 text-xl font-bold">
          Individual Registration QR Code
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          This QR code belongs exclusively to this participant.
        </p>

        <div className="mx-auto mt-7 inline-block rounded-2xl bg-white p-4">
          <QRCodeCanvas
            ref={canvasRef}
            value={registrationCode}
            size={240}
            level="H"
            includeMargin
          />
        </div>

        <p className="mt-5 text-lg font-bold text-white">
          {participantName}
        </p>

        <p className="mt-2 font-mono text-sm text-[#D5B56A]">
          {registrationCode}
        </p>

        <button
          type="button"
          onClick={downloadQRCode}
          className="mt-6 rounded-xl bg-[#D5B56A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#E8CC8B]"
        >
          Download QR Code
        </button>

        <p className="mx-auto mt-4 max-w-lg text-xs leading-6 text-slate-500">
          Present this QR code at the event entrance for registration
          verification and attendance check-in. A valid check-in
          requires a confirmed registration.
        </p>
      </div>
    </section>
  );
}
