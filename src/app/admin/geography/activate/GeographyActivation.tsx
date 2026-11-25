
"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type ActivationResult = {
  states_activated: number;
  lgas_activated: number;
  wards_activated: number;
};

export default function GeographyActivation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ActivationResult | null>(null);

  async function activateGeography() {
    const confirmed = window.confirm(
      "This will mark all imported states, LGAs and wards as verified and make them available for registration. Continue?"
    );

    if (!confirmed) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const supabase = createClient();

      const { data, error: activationError } = await supabase.rpc(
        "admin_bulk_verify_geography"
      );

      if (activationError) {
        throw new Error(activationError.message);
      }

      if (!data || data.length === 0) {
        throw new Error("The activation returned no results.");
      }

      setResult(data[0] as ActivationResult);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to activate geographical records."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-3xl border border-white/10 bg-[#1C1420] p-7 sm:p-9">
      <h2 className="text-xl font-bold">
        Activate Nigerian Geography
      </h2>

      <p className="mt-3 text-sm leading-7 text-slate-400">
        This operation verifies all imported states, their LGAs and
        their wards in one operation. Only an authorized super
        administrator can execute it.
      </p>

      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-slate-800 p-5">
          <p className="text-sm text-slate-400">States</p>
          <p className="mt-2 text-3xl font-black">37</p>
        </div>

        <div className="rounded-2xl bg-slate-800 p-5">
          <p className="text-sm text-slate-400">LGAs</p>
          <p className="mt-2 text-3xl font-black">774</p>
        </div>

        <div className="rounded-2xl bg-slate-800 p-5">
          <p className="text-sm text-slate-400">Wards</p>
          <p className="mt-2 text-3xl font-black">8,799</p>
        </div>
      </div>

      <div className="mt-7 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4">
        <p className="text-sm leading-6 text-amber-200">
          Important: This marks the imported geographical records as
          verified. It does not independently confirm their accuracy
          against official government records. Newly created settlements
          will remain pending verification.
        </p>
      </div>

      <button
        type="button"
        onClick={activateGeography}
        disabled={loading}
        className="mt-7 w-full rounded-xl bg-[#D5B56A] px-6 py-4 font-bold text-white transition hover:bg-[#E8CC8B] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Activating Geography..." : "Activate All Geography"}
      </button>

      {error && (
        <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5">
          <h3 className="font-bold text-emerald-300">
            Geography Activation Successful
          </h3>

          <div className="mt-4 space-y-2 text-sm text-slate-200">
            <p>States activated: {result.states_activated}</p>
            <p>LGAs activated: {result.lgas_activated}</p>
            <p>Wards activated: {result.wards_activated}</p>
          </div>
        </div>
      )}
    </div>
  );
}
