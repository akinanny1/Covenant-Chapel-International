
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/admin";
import { createServiceClient } from "@/lib/supabase/service";
import AdministratorManager from "./AdministratorManager";
import ScrollReveal from "@/components/ScrollReveal";

export const instant = false;

export default async function AdministratorsPage() {
  const admin = await requireAdmin();

  if (admin.role !== "super_admin") {
    redirect("/admin");
  }

  const supabase = createServiceClient();

  const [
    { data: administrators, error: adminError },
    { data: states, error: stateError },
    { data: lgas, error: lgaError },
    { data: programmes, error: programmeError },
  ] = await Promise.all([
    supabase
      .from("admins")
      .select(
        "id, user_id, full_name, role, state_id, lga_id, programme_id, active, created_at"
      )
      .order("created_at", { ascending: false }),

    supabase.from("states").select("id, name").order("name"),

    supabase
      .from("lgas")
      .select("id, name, state_id")
      .order("name"),

    supabase.from("programmes").select("id, title").order("title"),
  ]);

  if (adminError) {
    throw new Error(`Unable to load administrators: ${adminError.message}`);
  }

  if (stateError || lgaError || programmeError) {
    throw new Error("Unable to load administrator assignment options.");
  }

  return (
    <main className="min-h-screen bg-[#100B12] px-5 py-10 text-white sm:px-10">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}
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
              className="cci-button rounded-lg border border-[#D5B56A]/30 px-4 py-2 text-sm font-medium text-[#D5B56A] transition-all duration-300 hover:bg-[#D5B56A] hover:text-[#21150C]"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </ScrollReveal>

        {/* PAGE INTRODUCTION */}
        <ScrollReveal direction="up" delay={1}>
          <div className="mt-12 border-b border-[#D5B56A]/20 pb-8">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D5B56A]">
              CCI Administration
            </p>

            <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
              Administrator Management
            </h1>

            <p className="mt-3 max-w-2xl leading-7 text-slate-400">
              Create administrator accounts, assign roles and manage
              administrative access across the CCI platform.
            </p>
          </div>
        </ScrollReveal>

        {/* ADMINISTRATOR MANAGEMENT */}
        <ScrollReveal direction="up" delay={2}>
          <div className="mt-10">
            <AdministratorManager
              administrators={administrators ?? []}
              states={states ?? []}
              lgas={lgas ?? []}
              programmes={programmes ?? []}
              currentAdminUserId={admin.id}
            />
          </div>
        </ScrollReveal>

      </div>
    </main>
  );
}
