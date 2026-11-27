
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import QRCodeManager from "./QRCodeManager";

export const instant = false;

export default async function QRCodePage() {
  await connection();

  const admin = await requireAdmin();

  if (admin.role !== "super_admin") {
    redirect("/admin");
  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc("admin_get_qr_settings");

  const settings = Array.isArray(data) ? data[0] : null;

  const initialUrl =
    settings?.registration_url ||
    `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/register`;

  return (
    <main className="min-h-screen bg-[#100B12] px-5 py-10 text-white sm:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-3">
            <Image
              src="/images/cci-logo.png"
              alt="Covenant Chapel International logo"
              width={56}
              height={56}
              className="h-14 w-14 rounded-full border border-[#D5B56A]/30 bg-white object-contain p-1"
              priority
            />

            <div>
              <p className="text-sm font-bold tracking-wide text-white">
                COVENANT CHAPEL INTERNATIONAL
              </p>
              <p className="mt-1 text-xs text-[#D5B56A]">
                CCI Administration Portal
              </p>
            </div>
          </div>

          <Link
            href="/admin"
            className="rounded-lg border border-[#D5B56A]/30 px-4 py-2 text-sm font-medium text-[#D5B56A] transition hover:bg-[#D5B56A] hover:text-[#21150C]"
          >
            ← Back to Dashboard
          </Link>
        </div>

        <div className="mb-8 mt-12 border-b border-[#D5B56A]/20 pb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D5B56A]">
            CCI Administration
          </p>

          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
            QR Code Management
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">
            Manage the permanent Covenant Chapel International
            registration QR code and its destination.
          </p>
        </div>

        {error ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-300">
            Unable to load QR settings: {error.message}
          </div>
        ) : (
          <QRCodeManager
            initialUrl={initialUrl}
            updatedAt={settings?.updated_at ?? null}
          />
        )}
      </div>
    </main>
  );
}
