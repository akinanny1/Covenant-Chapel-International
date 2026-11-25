
"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ScrollReveal from "@/components/ScrollReveal";

export default function AcceptInvitationPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [validInvitation, setValidInvitation] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function verifySession() {
      const supabase = createClient();

      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        setMessage(
          "Your invitation could not be verified. Please open the latest invitation email."
        );
        setValidInvitation(false);
      } else {
        setValidInvitation(true);
      }

      setLoading(false);
    }

    verifySession();
  }, []);

  async function handlePasswordSetup(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("Your password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("The passwords do not match.");
      return;
    }

    setSaving(true);

    const supabase = createClient();

    const { error } = await supabase.auth.updateUser({
      password,
    });

    if (error) {
      setMessage(error.message);
      setSaving(false);
      return;
    }

    router.replace("/admin");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="cci-page-enter flex min-h-screen items-center justify-center bg-[#100B12] px-5 text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-[#D5B56A]/20 border-t-[#D5B56A]" />
          <p className="text-sm text-slate-400">
            Verifying your invitation...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="cci-page-enter relative flex min-h-screen items-center justify-center overflow-hidden bg-[#100B12] px-5 py-12 text-white">
      {/* SUBTLE GOLD BACKGROUND GLOW */}
      <div className="pointer-events-none absolute -left-32 top-10 h-80 w-80 rounded-full bg-[#D5B56A]/[0.06] blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#D5B56A]/[0.05] blur-[110px]" />

      <ScrollReveal direction="up" className="relative z-10 w-full max-w-md">
        <section className="cci-card w-full rounded-2xl border border-[#D5B56A]/20 bg-[#1C1420] p-7 shadow-2xl shadow-black/20 transition-all duration-500 hover:border-[#D5B56A]/40 sm:p-9">
          <div className="mb-8 text-center">
            <Image
              src="/images/cci-logo.png"
              alt="Covenant Chapel International logo"
              width={110}
              height={110}
              className="mx-auto mb-5 h-28 w-28 object-contain transition duration-500 hover:scale-110 hover:drop-shadow-[0_0_15px_rgba(213,181,106,0.4)]"
              priority
            />

            <p className="text-sm font-bold uppercase tracking-[0.15em] text-[#D5B56A]">
              Covenant Chapel International
            </p>

            <h1 className="mt-4 text-2xl font-bold">
              Set Up Your Account
            </h1>

            <p className="mt-3 text-sm leading-6 text-slate-400">
              Create a secure password to activate your administrator
              account and access the CCI administration dashboard.
            </p>
          </div>

          {validInvitation ? (
            <form onSubmit={handlePasswordSetup} className="space-y-5">
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  New Password
                </label>

                <input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-sm text-white outline-none transition-all duration-300 placeholder:text-slate-500 focus:border-[#D5B56A] focus:ring-2 focus:ring-[#D5B56A]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Confirm Password
                </label>

                <input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(event.target.value)
                  }
                  placeholder="Enter your password again"
                  className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-sm text-white outline-none transition-all duration-300 placeholder:text-slate-500 focus:border-[#D5B56A] focus:ring-2 focus:ring-[#D5B56A]/10"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="cci-button w-full rounded-xl bg-[#D5B56A] px-5 py-3 font-bold text-[#21150C] shadow-lg shadow-[#D5B56A]/10 transition-all duration-300 hover:bg-[#E8CC8B] hover:shadow-[#D5B56A]/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Setting Up Account..." : "Set Password & Continue"}
              </button>
            </form>
          ) : (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm leading-6 text-red-300">
              {message}
            </div>
          )}

          {validInvitation && message && (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
            >
              {message}
            </p>
          )}
        </section>
      </ScrollReveal>
    </main>
  );
}
