
import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import RegistrationManager from "./RegistrationManager";
import ScrollReveal from "@/components/ScrollReveal";

export const instant = false;

export default async function RegistrationsPage() {
  const admin = await requireAdmin();

  const supabase = await createClient();

  const { data: programmes, error } = await supabase
    .from("programmes")
    .select("id, title")
    .order("title");

  if (error) {
    throw new Error(
      `Unable to load programmes: ${error.message}`
    );
  }

  return (
    <main className="min-h-screen bg-[#100B12] px-5 py-10 text-white sm:px-10">
      <div className="mx-auto max-w-7xl">
        <ScrollReveal direction="up">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-3">
              <Image
                src="/images/cci-logo.png"
                alt="Covenant Chapel International logo"
                width={56}
                height={56}
                className="h-14 w-14 rounded-full border border-[#D5B56A]/30 bg-white object-contain p-1 transition duration-500 hover:scale-110 hover:shadow-[0_0_20px_rgba(213,181,106,0.35)]"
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
              className="cci-button rounded-lg border border-[#D5B56A]/30 px-4 py-2 text-sm font-medium text-[#D5B56A] transition hover:bg-[#D5B56A] hover:text-[#21150C]"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </ScrollReveal>

        <ScrollReveal direction="up" delay={1}>
          <div className="mt-12 border-b border-[#D5B56A]/20 pb-8">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D5B56A]">
              CCI Administration
            </p>

            <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
              Registration Management
            </h1>

            <p className="mt-3 max-w-2xl leading-7 text-slate-400">
              View, search, filter and manage participants registered
              for Covenant Chapel International programmes.
            </p>
          </div>
        </ScrollReveal>

        {/* REGISTRATION AND ATTENDANCE NAVIGATION */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <ScrollReveal direction="left" delay={2}>
            <Link
              href="/admin/attendance"
              className="cci-card block h-full rounded-2xl border border-[#D5B56A]/30 bg-[#1C1420] p-5 transition duration-300 hover:border-[#D5B56A] hover:bg-[#261A29]"
            >
              <h2 className="text-lg font-semibold text-white">
                Attendance Check-in
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-400">
                Scan participant QR codes or manually enter registration
                codes to record event attendance.
              </p>

              <span className="mt-4 inline-block text-sm font-semibold text-[#D5B56A] transition-transform duration-300 hover:translate-x-1">
                Open Check-in →
              </span>
            </Link>
          </ScrollReveal>

          <ScrollReveal direction="right" delay={3}>
            <Link
              href="/admin/attendance#history"
              className="cci-card block h-full rounded-2xl border border-[#D5B56A]/20 bg-[#1C1420] p-5 transition duration-300 hover:border-[#D5B56A] hover:bg-[#261A29]"
            >
              <h2 className="text-lg font-semibold text-white">
                Attendance History
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-400">
                Review participants who have checked in and monitor
                recorded attendance.
              </p>

              <span className="mt-4 inline-block text-sm font-semibold text-[#D5B56A] transition-transform duration-300 hover:translate-x-1">
                View History →
              </span>
            </Link>
          </ScrollReveal>
        </div>

        <ScrollReveal direction="up" delay={2}>
          <div className="mt-10">
            <RegistrationManager
              programmes={programmes ?? []}
              isSuperAdmin={admin.role === "super_admin"}
            />
          </div>
        </ScrollReveal>
      </div>
    </main>
  );
}
