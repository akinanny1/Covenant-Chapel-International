
"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Props = {
  stateId: string;
  stateName: string;
  isVerified: boolean;
};

export default function VerifyStateButton({
  stateId,
  stateName,
  isVerified,
}: Props) {
  const [verified, setVerified] = useState(isVerified);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function toggleVerification() {
    const action = verified ? "unverify" : "verify";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${stateName}?`
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");

    const supabase = createClient();

    const { error } = await supabase.rpc("admin_verify_state", {
      p_state_id: stateId,
      p_is_verified: !verified,
    });

    setLoading(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setVerified(!verified);
    setMessage(
      !verified
        ? "State verified successfully."
        : "Verification removed."
    );
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={toggleVerification}
        disabled={loading}
        className={`rounded-lg px-4 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
          verified
            ? "border border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20"
            : "bg-[#D5B56A] text-white hover:bg-[#E8CC8B]"
        }`}
      >
        {loading
          ? "Processing..."
          : verified
            ? "Remove Verification"
            : "Verify State"}
      </button>

      {message && (
        <p className="max-w-[220px] text-xs text-slate-400">
          {message}
        </p>
      )}
    </div>
  );
}
