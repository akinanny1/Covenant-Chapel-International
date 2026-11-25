
import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import WardManager from "./WardManager";
import ScrollReveal from "@/components/ScrollReveal";

export const instant = false;

export default async function WardsPage() {
  await requireAdmin();

  const supabase = await createClient();

  const { data: states, error } = await supabase.rpc("admin_list_states");

  if (error) {
    throw new Error(`Unable to load states: ${error.message}`);
  }

  return (
    <main className="min-h-screen bg-[#100B12] px-5 py-10 text-white sm:px-10">
      <div className="mx-auto max-w-7xl">
        <ScrollReveal direction="left">
          <Link
            href="/admin"
            className="cci-link text-sm text-[#D5B56A] transition hover:text-[#E8CC8B]"
          >
            ← Back to Dashboard
          </Link>
        </ScrollReveal>

        <ScrollReveal direction="up" delay={1}>
          <div className="mt-8">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D5B56A]">
              COVENANT CHAPEL INTERNATIONAL (CCI) Administration
            </p>

            <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
              Ward Management
            </h1>

            <p className="mt-3 max-w-2xl text-slate-400">
              Select a state and Local Government Area to review
              its wards and manage their verification status.
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal direction="up" delay={2}>
          <div className="mt-10">
            <WardManager states={states ?? []} />
          </div>
        </ScrollReveal>
      </div>
    </main>
  );
}
