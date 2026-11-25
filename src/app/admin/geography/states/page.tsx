
import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import VerifyStateButton from "./VerifyStateButton";
import ScrollReveal from "@/components/ScrollReveal";

export const instant = false;

export default async function StatesPage() {
  await requireAdmin();

  const supabase = await createClient();

  const { data: states, error } = await supabase.rpc("admin_list_states");

  if (error) {
    throw new Error(`Unable to load states: ${error.message}`);
  }

  const verifiedCount =
    states?.filter((state: { is_verified: boolean }) => state.is_verified)
      .length ?? 0;

  const totalStates = states?.length ?? 0;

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
              States Management
            </h1>

            <p className="mt-3 max-w-2xl text-slate-400">
              Review Nigeria's 36 states and the Federal Capital Territory.
              Verify each state after confirming its geographical information.
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <ScrollReveal direction="up" delay={1}>
            <SummaryCard label="Total States" value={totalStates} />
          </ScrollReveal>

          <ScrollReveal direction="up" delay={2}>
            <SummaryCard label="Verified States" value={verifiedCount} />
          </ScrollReveal>

          <ScrollReveal direction="up" delay={3}>
            <SummaryCard
              label="Pending Verification"
              value={totalStates - verifiedCount}
            />
          </ScrollReveal>
        </div>

        <ScrollReveal direction="up" delay={2}>
          <div className="mt-10 overflow-hidden rounded-2xl border border-slate-800 bg-[#1C1420] transition duration-300 hover:border-[#D5B56A]/40">
            <div className="border-b border-slate-800 px-6 py-5">
              <h2 className="text-lg font-semibold">All States</h2>
              <p className="mt-1 text-sm text-slate-400">
                Review and update verification status.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-slate-800/70 text-slate-300">
                  <tr>
                    <th className="px-6 py-4">State</th>
                    <th className="px-6 py-4">Code</th>
                    <th className="px-6 py-4">Total LGAs</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800">
                  {states?.map(
                    (state: {
                      id: string;
                      name: string;
                      code: string;
                      is_fct: boolean;
                      is_verified: boolean;
                      total_lgas: number;
                    }) => (
                      <tr
                        key={state.id}
                        className="transition-colors duration-200 hover:bg-slate-800/40"
                      >
                        <td className="px-6 py-4 font-medium">
                          {state.name}
                          {state.is_fct && (
                            <span className="ml-2 text-xs text-[#D5B56A]">
                              FCT
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-4 text-slate-400">
                          {state.code}
                        </td>

                        <td className="px-6 py-4">{state.total_lgas}</td>

                        <td className="px-6 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${
                              state.is_verified
                                ? "bg-emerald-500/10 text-emerald-400"
                                : "bg-amber-500/10 text-amber-400"
                            }`}
                          >
                            {state.is_verified ? "Verified" : "Pending"}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <VerifyStateButton
                            stateId={state.id}
                            stateName={state.name}
                            isVerified={state.is_verified}
                          />
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </main>
  );
}

function SummaryCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="cci-card rounded-2xl border border-slate-800 bg-[#1C1420] p-6 transition duration-300 hover:border-[#D5B56A]/50">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-3 text-3xl font-bold text-white">{value}</p>
    </div>
  );
}
