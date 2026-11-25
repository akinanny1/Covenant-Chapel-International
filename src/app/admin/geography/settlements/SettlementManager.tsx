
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

type Settlement = {
  id: string;
  lga_id: string;
  parent_settlement_id: string | null;
  name: string;
  settlement_type: string;
  is_verified: boolean;
  parent_name: string | null;
};

const settlementTypes = [
  { value: "city", label: "City" },
  { value: "town", label: "Town" },
  { value: "village", label: "Village" },
  { value: "community", label: "Community" },
  { value: "settlement", label: "Other Settlement" },
];

export default function SettlementManager({
  states,
}: {
  states: State[];
}) {
  const supabase = createClient();

  const [selectedState, setSelectedState] = useState("");
  const [selectedLga, setSelectedLga] = useState("");

  const [lgas, setLgas] = useState<Lga[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);

  const [name, setName] = useState("");
  const [settlementType, setSettlementType] = useState("town");
  const [parentSettlement, setParentSettlement] = useState("");

  const [loadingLgas, setLoadingLgas] = useState(false);
  const [loadingSettlements, setLoadingSettlements] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadLgas(stateId: string) {
    if (!stateId) {
      setLgas([]);
      setSelectedLga("");
      setSettlements([]);
      return;
    }

    setLoadingLgas(true);
    setError("");

    const { data, error } = await supabase.rpc("admin_list_lgas", {
      p_state_id: stateId,
    });

    if (error) {
      setError(error.message);
      setLgas([]);
    } else {
      setLgas(data ?? []);
    }

    setLoadingLgas(false);
  }

  async function loadSettlements(lgaId: string) {
    if (!lgaId) {
      setSettlements([]);
      return;
    }

    setLoadingSettlements(true);
    setError("");

    const { data, error } = await supabase.rpc(
      "admin_list_settlements",
      {
        p_lga_id: lgaId,
      }
    );

    if (error) {
      setError(error.message);
      setSettlements([]);
    } else {
      setSettlements(data ?? []);
    }

    setLoadingSettlements(false);
  }

  useEffect(() => {
    loadLgas(selectedState);
  }, [selectedState]);

  useEffect(() => {
    loadSettlements(selectedLga);
  }, [selectedLga]);

  function handleStateChange(value: string) {
    setSelectedState(value);
    setSelectedLga("");
    setSettlements([]);
    setParentSettlement("");
    setSuccess("");
  }

  function handleLgaChange(value: string) {
    setSelectedLga(value);
    setSettlements([]);
    setParentSettlement("");
    setSuccess("");
  }

  async function addSettlement(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedLga) {
      setError("Please select an LGA first.");
      return;
    }

    if (!name.trim()) {
      setError("Please enter a settlement name.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const { error } = await supabase.rpc("admin_create_settlement", {
      p_lga_id: selectedLga,
      p_name: name.trim(),
      p_settlement_type: settlementType,
      p_parent_settlement_id: parentSettlement || null,
    });

    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    setSuccess(
      `"${name.trim()}" has been added successfully and is awaiting verification.`
    );

    setName("");
    setSettlementType("town");
    setParentSettlement("");

    await loadSettlements(selectedLga);

    setSaving(false);
  }

  async function toggleVerification(settlement: Settlement) {
    const action = settlement.is_verified ? "unverify" : "verify";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} "${settlement.name}"?`
    );

    if (!confirmed) return;

    setUpdatingId(settlement.id);
    setError("");
    setSuccess("");

    const { error } = await supabase.rpc("admin_verify_settlement", {
      p_settlement_id: settlement.id,
      p_is_verified: !settlement.is_verified,
    });

    if (error) {
      setError(error.message);
    } else {
      setSuccess(`"${settlement.name}" status updated successfully.`);
      await loadSettlements(selectedLga);
    }

    setUpdatingId(null);
  }

  const verifiedCount = settlements.filter(
    (item) => item.is_verified
  ).length;

  const pendingCount = settlements.length - verifiedCount;

  return (
    <div className="space-y-8">
      {/* LOCATION FILTERS */}
      <section className="grid gap-5 rounded-2xl border border-slate-800 bg-[#1C1420] p-6 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Select State
          </label>

          <select
            value={selectedState}
            onChange={(event) => handleStateChange(event.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none focus:border-blue-500"
          >
            <option value="">Choose a state</option>

            {states.map((state) => (
              <option key={state.id} value={state.id}>
                {state.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Select Local Government Area
          </label>

          <select
            value={selectedLga}
            onChange={(event) => handleLgaChange(event.target.value)}
            disabled={!selectedState || loadingLgas}
            className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="">
              {loadingLgas ? "Loading LGAs..." : "Choose an LGA"}
            </option>

            {lgas.map((lga) => (
              <option key={lga.id} value={lga.id}>
                {lga.name}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* FEEDBACK */}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          {success}
        </div>
      )}

      {/* ADD SETTLEMENT FORM */}
      <section className="rounded-2xl border border-slate-800 bg-[#1C1420] p-6">
        <div className="mb-6">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#D5B56A]">
            Settlement Records
          </p>

          <h2 className="mt-2 text-xl font-semibold text-white">
            Add New Settlement
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Register a city, town, village or community under the selected LGA.
            New records will require verification.
          </p>
        </div>

        <form onSubmit={addSettlement} className="space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Settlement Name
              </label>

              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter settlement name"
                maxLength={150}
                required
                disabled={!selectedLga || saving}
                className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none placeholder:text-slate-600 focus:border-blue-500 disabled:opacity-50"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Settlement Type
              </label>

              <select
                value={settlementType}
                onChange={(event) => setSettlementType(event.target.value)}
                disabled={!selectedLga || saving}
                className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none focus:border-blue-500 disabled:opacity-50"
              >
                {settlementTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Parent Settlement
              <span className="ml-2 font-normal text-slate-500">
                (Optional)
              </span>
            </label>

            <select
              value={parentSettlement}
              onChange={(event) => setParentSettlement(event.target.value)}
              disabled={!selectedLga || saving}
              className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none focus:border-blue-500 disabled:opacity-50"
            >
              <option value="">No parent — main settlement</option>

              {settlements.map((settlement) => (
                <option key={settlement.id} value={settlement.id}>
                  {settlement.name} ({settlement.settlement_type})
                </option>
              ))}
            </select>

            <p className="mt-2 text-xs text-slate-500">
              Choose an existing settlement only if this record belongs under
              it.
            </p>
          </div>

          <button
            type="submit"
            disabled={!selectedLga || !name.trim() || saving}
            className="rounded-xl bg-[#D5B56A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#E8CC8B] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Adding Settlement..." : "Add Settlement"}
          </button>
        </form>
      </section>

      {/* SETTLEMENT STATISTICS */}
      {selectedLga && !loadingSettlements && (
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-[#1C1420] p-5">
            <p className="text-sm text-slate-400">Total Settlements</p>
            <p className="mt-2 text-3xl font-bold text-white">
              {settlements.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#1C1420] p-5">
            <p className="text-sm text-slate-400">Verified</p>
            <p className="mt-2 text-3xl font-bold text-emerald-400">
              {verifiedCount}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#1C1420] p-5">
            <p className="text-sm text-slate-400">Pending Verification</p>
            <p className="mt-2 text-3xl font-bold text-amber-400">
              {pendingCount}
            </p>
          </div>
        </section>
      )}

      {/* SETTLEMENT LIST */}
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#1C1420]">
        <div className="border-b border-slate-800 p-6">
          <h2 className="text-xl font-semibold text-white">
            Settlement Records
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Review and verify settlements registered under the selected LGA.
          </p>
        </div>

        {!selectedState ? (
          <div className="p-10 text-center text-slate-400">
            Select a state to begin.
          </div>
        ) : !selectedLga ? (
          <div className="p-10 text-center text-slate-400">
            Select an LGA to view its settlements.
          </div>
        ) : loadingSettlements ? (
          <div className="p-10 text-center text-slate-400">
            Loading settlement records...
          </div>
        ) : settlements.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-medium text-white">
              No settlement records found.
            </p>

            <p className="mt-2 text-sm text-slate-400">
              Use the form above to add the first settlement for this LGA.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-[#100B12] text-slate-400">
                <tr>
                  <th className="px-6 py-4 font-medium">Settlement</th>
                  <th className="px-6 py-4 font-medium">Type</th>
                  <th className="px-6 py-4 font-medium">Parent</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 text-right font-medium">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {settlements.map((settlement) => (
                  <tr key={settlement.id}>
                    <td className="px-6 py-4 font-medium text-white">
                      {settlement.name}
                    </td>

                    <td className="px-6 py-4 capitalize text-slate-300">
                      {settlement.settlement_type.replaceAll("_", " ")}
                    </td>

                    <td className="px-6 py-4 text-slate-400">
                      {settlement.parent_name || "Main settlement"}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          settlement.is_verified
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-amber-500/10 text-amber-400"
                        }`}
                      >
                        {settlement.is_verified ? "Verified" : "Pending"}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleVerification(settlement)}
                        disabled={updatingId === settlement.id}
                        className={`rounded-lg px-4 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          settlement.is_verified
                            ? "bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                            : "bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                        }`}
                      >
                        {updatingId === settlement.id
                          ? "Updating..."
                          : settlement.is_verified
                            ? "Unverify"
                            : "Verify"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
