
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type State = {
  id: string;
  name: string;
};

type Lga = {
  id: string;
  name: string;
};

type Ward = {
  id: string;
  lga_id: string;
  name: string;
  name_local: string | null;
  slug: string | null;
  is_verified: boolean;
};

export default function WardManager({ states }: { states: State[] }) {
  const [selectedState, setSelectedState] = useState(states[0]?.id ?? "");
  const [selectedLga, setSelectedLga] = useState("");
  const [lgas, setLgas] = useState<Lga[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [loadingLgas, setLoadingLgas] = useState(false);
  const [loadingWards, setLoadingWards] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadLgas() {
      setSelectedLga("");
      setLgas([]);
      setWards([]);
      setError("");
      setMessage("");

      if (!selectedState) return;

      setLoadingLgas(true);

      const supabase = createClient();

      const { data, error } = await supabase.rpc("admin_list_lgas", {
        p_state_id: selectedState,
      });

      if (error) {
        setError(error.message);
      } else {
        const results = (data ?? []) as Lga[];
        setLgas(results);

        if (results.length > 0) {
          setSelectedLga(results[0].id);
        }
      }

      setLoadingLgas(false);
    }

    loadLgas();
  }, [selectedState]);

  useEffect(() => {
    async function loadWards() {
      if (!selectedLga) {
        setWards([]);
        return;
      }

      setLoadingWards(true);
      setError("");
      setMessage("");

      const supabase = createClient();

      const { data, error } = await supabase.rpc("admin_list_wards", {
        p_lga_id: selectedLga,
      });

      if (error) {
        setError(error.message);
        setWards([]);
      } else {
        setWards((data ?? []) as Ward[]);
      }

      setLoadingWards(false);
    }

    loadWards();
  }, [selectedLga]);

  async function toggleVerification(ward: Ward) {
    const action = ward.is_verified ? "remove verification from" : "verify";

    if (!window.confirm(`Are you sure you want to ${action} ${ward.name}?`)) {
      return;
    }

    setError("");
    setMessage("");

    const supabase = createClient();

    const { error } = await supabase.rpc("admin_verify_ward", {
      p_ward_id: ward.id,
      p_is_verified: !ward.is_verified,
    });

    if (error) {
      setError(error.message);
      return;
    }

    setWards((current) =>
      current.map((item) =>
        item.id === ward.id
          ? { ...item, is_verified: !item.is_verified }
          : item
      )
    );

    setMessage(
      `${ward.name} ${
        !ward.is_verified ? "verified" : "verification removed"
      } successfully.`
    );
  }

  const verifiedCount = wards.filter((ward) => ward.is_verified).length;
  const pendingCount = wards.length - verifiedCount;

  return (
    <div>
      <div className="grid gap-4 rounded-2xl border border-slate-800 bg-[#1C1420] p-6 md:grid-cols-2">
        <div>
          <label
            htmlFor="ward-state"
            className="mb-3 block text-sm font-semibold text-slate-300"
          >
            Select State
          </label>

          <select
            id="ward-state"
            value={selectedState}
            onChange={(event) => setSelectedState(event.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none focus:border-blue-500"
          >
            {states.map((state) => (
              <option key={state.id} value={state.id}>
                {state.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="ward-lga"
            className="mb-3 block text-sm font-semibold text-slate-300"
          >
            Select Local Government Area
          </label>

          <select
            id="ward-lga"
            value={selectedLga}
            onChange={(event) => setSelectedLga(event.target.value)}
            disabled={loadingLgas || lgas.length === 0}
            className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none focus:border-blue-500 disabled:opacity-50"
          >
            {loadingLgas ? (
              <option value="">Loading LGAs...</option>
            ) : lgas.length === 0 ? (
              <option value="">No LGAs available</option>
            ) : (
              lgas.map((lga) => (
                <option key={lga.id} value={lga.id}>
                  {lga.name}
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Total Wards" value={wards.length} />
        <SummaryCard label="Verified Wards" value={verifiedCount} />
        <SummaryCard label="Pending Verification" value={pendingCount} />
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-slate-800 bg-[#1C1420]">
        <div className="border-b border-slate-800 px-6 py-5">
          <h2 className="text-lg font-semibold">
            {states.find((state) => state.id === selectedState)?.name ?? "State"}
            {" — "}
            {lgas.find((lga) => lga.id === selectedLga)?.name ?? "LGA"} Wards
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Review imported ward records before verification.
          </p>
        </div>

        {loadingLgas || loadingWards ? (
          <div className="p-10 text-center text-slate-400">
            Loading geographical records...
          </div>
        ) : error ? (
          <div className="p-6 text-sm text-red-400">{error}</div>
        ) : wards.length === 0 ? (
          <div className="p-10 text-center text-slate-400">
            No wards found for this LGA.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-slate-800/70 text-slate-300">
                <tr>
                  <th className="px-6 py-4">Ward Name</th>
                  <th className="px-6 py-4">Local Name</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {wards.map((ward) => (
                  <tr key={ward.id} className="hover:bg-slate-800/40">
                    <td className="px-6 py-4 font-medium">{ward.name}</td>

                    <td className="px-6 py-4 text-slate-400">
                      {ward.name_local || "—"}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          ward.is_verified
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-amber-500/10 text-amber-400"
                        }`}
                      >
                        {ward.is_verified ? "Verified" : "Pending"}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={() => toggleVerification(ward)}
                        className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                          ward.is_verified
                            ? "border border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20"
                            : "bg-[#D5B56A] text-white hover:bg-[#E8CC8B]"
                        }`}
                      >
                        {ward.is_verified
                          ? "Remove Verification"
                          : "Verify Ward"}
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
