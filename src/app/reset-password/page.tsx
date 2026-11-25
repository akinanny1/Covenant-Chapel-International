
"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ScrollReveal from "@/components/ScrollReveal";

export default function ResetPasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        throw updateError;
      }

      setSuccess("Your password has been updated successfully.");

      await supabase.auth.signOut();

      setTimeout(() => {
        router.replace("/admin/login");
      }, 2000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="cci-page-enter relative flex min-h-screen items-center justify-center overflow-hidden bg-[#100B12] px-4 py-12 text-white">

      {/* Decorative gold background effects */}
      <div className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-[#D5B56A]/10 blur-[100px]" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-[#D5B56A]/10 blur-[100px]" />

      <ScrollReveal direction="up" className="relative z-10 w-full max-w-md">
        <div className="cci-card w-full rounded-2xl border border-[#D5B56A]/20 bg-[#1C1420] p-8 shadow-2xl transition duration-500 hover:border-[#D5B56A]/40 sm:p-9">

          {/* CCI Logo */}
          <div className="mb-6 flex justify-center">
            <Image
              src="/images/cci-logo.png"
              alt="Covenant Chapel International Logo"
              width={140}
              height={140}
              priority
              className="h-28 w-28 object-contain transition duration-500 hover:scale-105 hover:drop-shadow-[0_0_15px_rgba(213,181,106,0.35)]"
            />
          </div>

          {/* Heading */}
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D5B56A]">
              Covenant Chapel International
            </p>

            <h1 className="mt-4 text-2xl font-bold">
              Reset Administrator Password
            </h1>

            <p className="mt-3 text-center text-sm leading-6 text-slate-400">
              Enter your new password below.
            </p>
          </div>

          <form onSubmit={handleReset} className="mt-8 space-y-5">

            <div>
              <label
                htmlFor="new-password"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                New Password
              </label>

              <input
                id="new-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none transition duration-300 placeholder:text-slate-600 focus:border-[#D5B56A] focus:ring-2 focus:ring-[#D5B56A]/10"
                placeholder="Enter new password"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Confirm New Password
              </label>

              <input
                id="confirm-new-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none transition duration-300 placeholder:text-slate-600 focus:border-[#D5B56A] focus:ring-2 focus:ring-[#D5B56A]/10"
                placeholder="Confirm new password"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm leading-6 text-red-300"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm leading-6 text-emerald-300"
              >
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="cci-button w-full rounded-xl bg-[#D5B56A] px-4 py-3 font-bold text-[#21150C] shadow-lg shadow-[#D5B56A]/10 transition duration-300 hover:bg-[#E8CC8B] hover:shadow-[#D5B56A]/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Updating Password..." : "Update Password"}
            </button>
          </form>

          <p className="mt-7 text-center text-xs text-slate-500">
            CCI Administration Portal
          </p>
        </div>
      </ScrollReveal>
    </main>
  );
}
