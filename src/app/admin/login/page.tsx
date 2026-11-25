
"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setRecoveryMessage("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        console.error("SUPABASE LOGIN ERROR:", {
          message: loginError.message,
          status: loginError.status,
          code: loginError.code,
        });

        throw loginError;
      }

      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordRecovery() {
    setError("");
    setRecoveryMessage("");

    if (!email.trim()) {
      setError("Enter your administrator email address first.");
      return;
    }

    setRecoveryLoading(true);

    try {
      const supabase = createClient();

      const { error: recoveryError } =
        await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        });
        console.log(
  "RECOVERY REQUEST COOKIE NAMES:",
  document.cookie
    .split(";")
    .map((cookie) => cookie.trim().split("=")[0])
);

      if (recoveryError) {
        throw recoveryError;
      }

      setRecoveryMessage(
        "If the account is eligible, a password recovery email will be sent. Check your inbox."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send the recovery email. Please try again."
      );
    } finally {
      setRecoveryLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#100B12] px-4 py-12 text-white">
      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-[#D5B56A]/10 blur-3xl" />

      <div className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-[#D5B56A]/10 blur-3xl" />

      <div className="cci-page-enter relative w-full max-w-md rounded-2xl border border-[#D5B56A]/20 bg-[#1C1420] p-8 shadow-2xl shadow-black/30 transition duration-500 hover:border-[#D5B56A]/40 sm:p-9">
        <div className="mb-8 text-center">
          <div className="group mx-auto mb-6 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-[#D5B56A]/40 bg-white p-1 shadow-lg shadow-black/20 transition duration-500 hover:scale-105 hover:shadow-[0_0_30px_rgba(213,181,106,0.3)]">
            <Image
              src="/images/cci-logo.png"
              alt="Covenant Chapel International logo"
              width={96}
              height={96}
              priority
              className="h-full w-full rounded-full object-contain transition duration-500 group-hover:scale-105"
            />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-white">
            CCI Administration
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            Covenant Chapel International
          </p>

          <p className="mt-1 text-sm text-[#D5B56A]">
            Administrator Sign In
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-slate-200"
            >
              Administrator Email
            </label>

            <input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="w-full rounded-lg border border-white/10 bg-[#100B12] px-4 py-3 text-white outline-none transition duration-300 placeholder:text-slate-500 focus:border-[#D5B56A] focus:ring-2 focus:ring-[#D5B56A]/20"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-slate-200"
            >
              Password
            </label>

            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-lg border border-white/10 bg-[#100B12] px-4 py-3 text-white outline-none transition duration-300 placeholder:text-slate-500 focus:border-[#D5B56A] focus:ring-2 focus:ring-[#D5B56A]/20"
            />

            <div className="mt-3 text-right">
              <button
                type="button"
                onClick={handlePasswordRecovery}
                disabled={recoveryLoading}
                className="text-sm font-medium text-[#D5B56A] transition duration-300 hover:text-[#E8CC8B] disabled:opacity-60"
              >
                {recoveryLoading
                  ? "Sending recovery email..."
                  : "Forgot password?"}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              {error}
            </div>
          )}

          {recoveryMessage && (
            <div
              role="status"
              className="rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-300"
            >
              {recoveryMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || recoveryLoading}
            className="cci-button w-full rounded-lg bg-[#D5B56A] px-4 py-3 font-semibold text-[#21150C] transition duration-300 hover:bg-[#E8CC8B] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="mt-8 border-t border-white/10 pt-5 text-center">
          <p className="text-xs leading-6 text-slate-400">
            COVENANT CHAPEL INTERNATIONAL (CCI)
          </p>

          <p className="mt-1 text-xs text-slate-500">
            National Event & Programme Registration Management System
          </p>
        </div>
      </div>
    </main>
  );
}
