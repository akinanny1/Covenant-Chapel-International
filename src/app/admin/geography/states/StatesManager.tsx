
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type StateRecord = {
  id: string;
  name: string;
  code: string | null;
  is_fct: boolean;
  is_verified: boolean;
  total_lgas: number;
};

export default function StatesManager() {
  const [states, setStates] = useState<StateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const supabase = createClient();

  async function loadStates() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase.rpc("admin_list_states");

    if (error) {
      setError(error.message);
      setStates([]);
    } else {
      setStates((data || []) as StateRecord[]);
    }

    setLoading(false);
  }

  async function toggleVerification(state: StateRecord) {
    const nextStatus = !state.is_verified;

    const confirmed = window.confirm(
      `${nextStatus ? "Verify" : "Unverify"} ${state.name}?`
    );

    if (!confirmed) return;

    setSavingId(state.id);
    setError("");

    const { error } = await supabase.rpc("admin_verify_state", {
      p_state_id: state.id,
      p_is_verified: nextStatus,
    });

    if (error) {
      setError(error.message);
    } else {
      setStates((current) =>
        current.map((item) =>
          item.id === state.id
            ? { ...item, is_verified: nextStatus }
            : item
        )
      );
    }

    setSavingId(null);
  }

  useEffect(() => {
    loadStates();
    // Load the records once when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredStates = states.filter((state) =>
    state.name.toLowerCase().includes(search.toLowerCase())
  );

  const verifiedCount = states.filter((state) => state.is_verified).length;
  const pendingCount = states.length - verifiedCount;
  const totalLGAs = states.reduce(
    (total, state) => total + Number(state.total_lgas || 0),
    0
  );

  return (
    <main className="min-h-screen bg-[#070B16] px-5 py-10 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <a
          href="/admin"
          className="mb-8 inline-flex text-sm text-[#D5B56A] transition hover:text-blue-300"
        >
          ← Back to Dashboard
        </a>

        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-[#D5B56A]">
              Geographical Management
            </p>

            <h1 className="text-3xl font-bold sm:text-4xl">
              States & FCT
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-400">
              Review Nigeria&apos;s 36 states and the Federal Capital
              Territory. Verify each state before making its geographical
              records available for public registration.
            </p>
          </div>

          <button
            onClick={loadStates}
            disabled={loading}
            className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh Records"}
          </button>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard label="Total States & FCT" value={states.length} />
          <SummaryCard label="Verified" value={verifiedCount} />
          <SummaryCard label="Pending Review" value={pendingCount} />
          <SummaryCard label="Total LGAs" value={totalLGAs} />
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0D1425]">
          <div className="flex flex-col gap-4 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold">Geographical Records</h2>
              <p className="mt-1 text-sm text-gray-400">
                Review and manage state verification.
              </p>
            </div>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search states..."
              className="w-full rounded-xl border border-white/10 bg-[#070B16] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-blue-500 sm:max-w-xs"
            />
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-gray-400">
              Loading geographical records...
            </div>
          ) : states.length === 0 ? (
            <div className="p-12 text-center text-sm text-gray-400">
              No state records were returned.
            </div>
          ) : filteredStates.length === 0 ? (
            <div className="p-12 text-center text-sm text-gray-400">
              No matching states found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-gray-400">
                  <tr>
                    <th className="px-5 py-4">State</th>
                    <th className="px-5 py-4">LGAs</th>
                    <th className="px-5 py-4">Verification</th>
                    <th className="px-5 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {filteredStates.map((state) => (
                    <tr key={state.id} className="transition hover:bg-white/[0.025]">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-white">
                          {state.name}
                        </div>
                        {state.is_fct && (
                          <span className="mt-1 inline-block text-xs text-[#D5B56A]">
                            Federal Capital Territory
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {state.total_lgas}
                      </td>

                      <td className="px-5 py-4">
                        {state.is_verified ? (
                          <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
                            Verified
                          </span>
                        ) : (
                          <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-400">
                            Pending
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => toggleVerification(state)}
                          disabled={savingId === state.id}
                          className={`rounded-lg px-4 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                            state.is_verified
                              ? "border border-red-500/20 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                              : "bg-[#D5B56A] text-white hover:bg-[#E8CC8B]"
                          }`}
                        >
                          {savingId === state.id
                            ? "Saving..."
                            : state.is_verified
                              ? "Unverify"
                              : "Verify State"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-t border-white/10 px-5 py-4 text-xs text-gray-500">
            Showing {filteredStates.length} of {states.length} records
          </div>
        </section>

        <p className="mt-6 text-xs leading-5 text-gray-500">
          Important: Verifying a state does not automatically verify its LGAs
          or wards. Those records will have their own review process.
        </p>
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
    <div className="rounded-2xl border border-white/10 bg-[#0D1425] p-5">
      <p className="text-sm text-gray-400">{label}</p>
      <p className="mt-3 text-3xl font-bold text-white">{value}</p>
    </div>
  );
}
