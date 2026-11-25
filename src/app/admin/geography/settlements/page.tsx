
import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import SettlementManager from "./SettlementManager";
import ScrollReveal from "@/components/ScrollReveal";

export const instant = false;

export default async function SettlementsPage() {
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
          <div className="mt-8 flex items-center gap-4">
            <Image
              src="/images/cci-logo.png"
              alt="Covenant Chapel International logo"
              width={80}
              height={80}
              className="h-20 w-20 rounded-full border border-[#D5B56A]/30 bg-white object-contain p-1 transition duration-500 hover:scale-110 hover:shadow-[0_0_20px_rgba(213,181,106,0.35)]"
              priority
            />

            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#D5B56A]">
                Covenant Chapel International
              </p>

              <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
                Settlement Management
              </h1>
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal direction="up" delay={2}>
          <p className="mt-4 max-w-2xl text-slate-400">
            Review and manage towns, villages, communities and other
            settlements within the Local Government Areas.
          </p>
        </ScrollReveal>

        <ScrollReveal direction="up" delay={3}>
          <div className="mt-10">
            <SettlementManager states={states ?? []} />
          </div>
        </ScrollReveal>
      </div>
    </main>
  );
}
