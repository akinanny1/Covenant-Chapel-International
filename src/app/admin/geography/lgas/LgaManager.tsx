
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type State = {
  id: string;
  name: string;
};

type Lga = {
  id: string;
  state_id: string;
  state_name: string;
  name: string;
  is_verified: boolean;
  total_wards: number;
};

export default function LgaManager({ states }: { states: State[] }) {
  const [selectedState, setSelectedState] = useState(states[0]?.id ?? "");
  const [lgas, setLgas] = useState<Lga[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadLgas() {
      if (!selectedState) {
        setLgas([]);
        return;
      }

      setLoading(true);
      setError("");
      setMessage("");

      const supabase = createClient();

      const { data, error } = await supabase.rpc("admin_list_lgas", {
        p_state_id: selectedState,
      });

      if (error) {
        setError(error.message);
        setLgas([]);
      } else {
        setLgas((data ?? []) as Lga[]);
      }

      setLoading(false);
    }

    loadLgas();
  }, [selectedState]);

  async function toggleVerification(lga: Lga) {
    const action = lga.is_verified ? "remove verification from" : "verify";

    if (!window.confirm(`Are you sure you want to ${action} ${lga.name}?`)) {
      return;
    }

    setMessage("");
    setError("");

    const supabase = createClient();

    const { error } = await supabase.rpc("admin_verify_lga", {
      p_lga_id: lga.id,
      p_is_verified: !lga.is_verified,
    });

    if (error) {
      setError(error.message);
      return;
    }

    setLgas((current) =>
      current.map((item) =>
        item.id === lga.id
          ? { ...item, is_verified: !item.is_verified }
          : item
      )
    );

    setMessage(
      `${lga.name} ${
        !lga.is_verified ? "verified" : "verification removed"
      } successfully.`
    );
  }

  const verifiedCount = lgas.filter((lga) => lga.is_verified).length;
  const pendingCount = lgas.length - verifiedCount;

  return (
    <div>
      <div className="rounded-2xl border border-slate-800 bg-[#1C1420] p-6">
        <label
          htmlFor="state"
          className="mb-3 block text-sm font-semibold text-slate-300"
        >
          Select State
        </label>

        <select
          id="state"
          value={selectedState}
          onChange={(event) => setSelectedState(event.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none focus:border-blue-500 sm:max-w-md"
        >
          {states.map((state) => (
            <option key={state.id} value={state.id}>
              {state.name}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Total LGAs" value={lgas.length} />
        <SummaryCard label="Verified LGAs" value={verifiedCount} />
        <SummaryCard label="Pending Verification" value={pendingCount} />
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-slate-800 bg-[#1C1420]">
        <div className="border-b border-slate-800 px-6 py-5">
          <h2 className="text-lg font-semibold">
            {states.find((state) => state.id === selectedState)?.name ??
              "Selected State"}{" "}
            LGAs
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Review each Local Government Area before verification.
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-400">
            Loading Local Government Areas...
          </div>
        ) : error ? (
          <div className="p-6 text-sm text-red-400">{error}</div>
        ) : lgas.length === 0 ? (
          <div className="p-10 text-center text-slate-400">
            No LGAs found for this state.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-slate-800/70 text-slate-300">
                <tr>
                  <th className="px-6 py-4">LGA Name</th>
                  <th className="px-6 py-4">Total Wards</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {lgas.map((lga) => (
                  <tr key={lga.id} className="hover:bg-slate-800/40">
                    <td className="px-6 py-4 font-medium">{lga.name}</td>

                    <td className="px-6 py-4 text-slate-300">
                      {lga.total_wards}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          lga.is_verified
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-amber-500/10 text-amber-400"
                        }`}
                      >
                        {lga.is_verified ? "Verified" : "Pending"}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={() => toggleVerification(lga)}
                        className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                          lga.is_verified
                            ? "border border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20"
                            : "bg-[#D5B56A] text-white hover:bg-[#E8CC8B]"
                        }`}
                      >
                        {lga.is_verified
                          ? "Remove Verification"
                          : "Verify LGA"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {message && (
        <p className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">
          {message}
        </p>
      )}

      {error && (
        <p className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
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
    <div className="rounded-2xl border border-slate-800 bg-[#1C1420] p-6">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-3 text-3xl font-bold">{value}</p>
    </div>
  );
}
