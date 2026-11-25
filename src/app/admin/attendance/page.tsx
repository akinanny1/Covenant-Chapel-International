
import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/admin";
import AttendanceManager from "./AttendanceManager";
import { connection } from "next/server";
import ScrollReveal from "@/components/ScrollReveal";

export const instant = false;

export default async function AttendancePage() {
  await connection();

  await requireAdmin();

  return (
    <main className="min-h-screen bg-[#100B12] px-5 py-10 text-white sm:px-10">
      <div className="mx-auto max-w-7xl">

        {/* BACK TO DASHBOARD */}
        <ScrollReveal direction="up">
          <Link
            href="/admin"
            className="cci-link inline-block text-sm text-[#D5B56A] transition-all duration-300 hover:text-[#E8CC8B] hover:translate-x-1"
          >
            ← Back to Dashboard
          </Link>
        </ScrollReveal>

        {/* PAGE HEADER */}
        <ScrollReveal direction="up" delay={1}>
          <div className="mt-8 flex items-center gap-4">
            <Image
              src="/images/cci-logo.png"
              alt="Covenant Chapel International logo"
              width={80}
              height={80}
              className="h-20 w-20 object-contain transition duration-500 hover:scale-110 hover:drop-shadow-[0_0_15px_rgba(213,181,106,0.4)]"
              priority
            />

            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#D5B56A]">
                Covenant Chapel International
              </p>

              <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
                Attendance Management
              </h1>
            </div>
          </div>
        </ScrollReveal>

        {/* DESCRIPTION */}
        <ScrollReveal direction="up" delay={2}>
          <p className="mt-4 max-w-2xl leading-7 text-slate-400">
            Verify participant registrations, record event check-ins
            and monitor attendance across CCI programmes and events.
          </p>
        </ScrollReveal>

        {/* ATTENDANCE INTERFACE */}
        <ScrollReveal direction="up" delay={3}>
          <div className="mt-10">
            <AttendanceManager />
          </div>
        </ScrollReveal>

      </div>
    </main>
  );
}
