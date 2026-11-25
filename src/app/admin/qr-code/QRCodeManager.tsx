
"use client";

import { useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { createClient } from "@/lib/supabase/client";

type Props = {
  initialUrl: string;
  updatedAt: string | null;
};

export default function QRCodeManager({
  initialUrl,
  updatedAt,
}: Props) {
  const [url, setUrl] = useState(initialUrl);
  const [savedUrl, setSavedUrl] = useState(initialUrl);
  const [lastUpdated, setLastUpdated] = useState(updatedAt);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const qrContainerRef = useRef<HTMLDivElement>(null);

  const isPlaceholder =
    url.includes("yourdomain.com") || url.includes("localhost");

  async function saveSettings() {
    setMessage("");
    setError("");

    let parsedUrl: URL;

    try {
      parsedUrl = new URL(url.trim());
    } catch {
      setError("Please enter a valid registration URL.");
      return;
    }

    const isLocalhost =
      parsedUrl.hostname === "localhost" ||
      parsedUrl.hostname === "127.0.0.1";

    if (parsedUrl.protocol !== "https:" && !isLocalhost) {
      setError("Your permanent registration URL must use HTTPS.");
      return;
    }

    if (parsedUrl.username || parsedUrl.password) {
      setError("URLs containing usernames or passwords are not allowed.");
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();

      const { error: saveError } = await supabase.rpc(
        "admin_update_qr_settings",
        {
          p_registration_url: url.trim(),
        }
      );

      if (saveError) {
        throw saveError;
      }

      setSavedUrl(url.trim());
      setLastUpdated(new Date().toISOString());
      setMessage("QR registration destination saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save QR settings."
      );
    } finally {
      setSaving(false);
    }
  }

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Registration URL copied.");
      setError("");
    } catch {
      setError("Unable to copy the URL. Please copy it manually.");
    }
  }

  function downloadQRCode() {
    const canvas = qrContainerRef.current?.querySelector("canvas");

    if (!canvas) {
      setError("QR code is not ready for download.");
      return;
    }

    const imageUrl = canvas.toDataURL("image/png");
    const downloadLink = document.createElement("a");

    downloadLink.href = imageUrl;
    downloadLink.download = "COVENANT CHAPEL INTERNATIONAL (CCI)-Registration-QR.png";
    downloadLink.click();
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_420px]">
      <section className="rounded-2xl border border-slate-800 bg-[#1C1420] p-6">
        <h2 className="text-xl font-semibold">
          Registration Destination
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-400">
          Set the web address visitors will open when they scan the
          official COVENANT CHAPEL INTERNATIONAL (CCI) registration QR code.
        </p>

        <label
          htmlFor="registration-url"
          className="mb-2 mt-7 block text-sm font-medium text-slate-300"
        >
          Registration URL
        </label>

        <input
          id="registration-url"
          type="url"
          value={url}
          onChange={(event) => {
            setUrl(event.target.value);
            setMessage("");
            setError("");
          }}
          placeholder="https://your-official-domain.com/register"
          className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500"
        />

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={saveSettings}
            disabled={saving || !url.trim()}
            className="rounded-xl bg-[#D5B56A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#E8CC8B] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save QR Settings"}
          </button>

          <button
            type="button"
            onClick={copyUrl}
            className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
          >
            Copy URL
          </button>
        </div>

        {message && (
          <p className="mt-4 rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-400">
            {message}
          </p>
        )}

        {error && (
          <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
            {error}
          </p>
        )}

        <div className="mt-8 border-t border-slate-800 pt-6">
          <h3 className="font-semibold text-white">Saved Configuration</h3>

          <p className="mt-3 break-all text-sm text-slate-400">
            <span className="text-slate-500">Saved URL: </span>
            {savedUrl}
          </p>

          <p className="mt-3 text-sm text-slate-400">
            <span className="text-slate-500">Last updated: </span>
            {lastUpdated
  ? new Date(lastUpdated).toISOString().replace("T", " ").slice(0, 19) + " UTC"
  : "Not available"}
          </p>
        </div>

        <div className="mt-6 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <h3 className="text-sm font-semibold text-amber-300">
            Important deployment note
          </h3>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            Do not print or distribute this QR code as the permanent
            national code until the official website domain is confirmed
            and the registration link has been tested on a live deployment.
          </p>

          {isPlaceholder && (
            <p className="mt-3 text-sm font-medium text-amber-400">
              Your current URL appears to be a development or placeholder
              address.
            </p>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-[#1C1420] p-6">
        <h2 className="text-center text-xl font-semibold">
          QR Code Preview
        </h2>

        <p className="mt-2 text-center text-sm text-slate-400">
          Scan to open the registration destination.
        </p>

        <div className="mt-7 flex justify-center">
          <div
            ref={qrContainerRef}
            className="rounded-2xl bg-white p-5"
          >
            <QRCodeCanvas
              value={url.trim() || "https://example.com/register"}
              size={280}
              level="H"
              includeMargin={true}
              bgColor="#FFFFFF"
              fgColor="#071629"
            />
          </div>
        </div>

        <p className="mt-5 break-all text-center text-xs text-slate-500">
          {url}
        </p>

        <button
          type="button"
          onClick={downloadQRCode}
          className="mt-6 w-full rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-200"
        >
          Download QR Code (PNG)
        </button>

        <p className="mt-4 text-center text-xs leading-5 text-slate-500">
          High-resolution QR preview with error correction level H.
          The downloaded QR image can be used for testing and later
          incorporated into official branded materials.
        </p>
      </section>
    </div>
  );
}
