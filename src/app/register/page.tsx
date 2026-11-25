
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import RegistrationForm from "./RegistrationForm";
import ScrollReveal from "@/components/ScrollReveal";

export const instant = false;

type Programme = {
  id: string;
  title: string;
  slug: string;
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ programme?: string }>;
}) {
  const { programme: programmeSlug } = await searchParams;

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("programmes")
    .select("id, title, slug")
    .eq("published", true)
    .eq("status", "active")
    .order("title");

  if (error) {
    throw new Error(`Unable to load programmes: ${error.message}`);
  }

  const programmes = (data ?? []) as Programme[];

  return (
    <main className="min-h-screen bg-[#100B12] text-white">
      <header className="border-b border-[#D5B56A]/20 bg-[#160E17]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-10">
          <Link href="/" className="group flex items-center gap-3">
            <Image
              src="/images/cci-logo.png"
              alt="Covenant Chapel International logo"
              width={54}
              height={54}
              className="rounded-full object-contain transition duration-500 group-hover:scale-110 group-hover:drop-shadow-[0_0_12px_rgba(213,181,106,0.45)]"
              priority
            />

            <span className="text-sm font-black tracking-wide sm:text-base">
              COVENANT CHAPEL INTERNATIONAL
              <span className="block text-xs font-semibold tracking-[0.25em] text-[#D5B56A]">
                CCI
              </span>
            </span>
          </Link>

          <Link
            href="/programmes"
            className="cci-link text-sm font-semibold text-slate-300 transition hover:text-[#D5B56A]"
          >
            Browse Programmes
          </Link>
        </div>
      </header>

      <section className="relative overflow-hidden px-5 py-16 sm:px-10 sm:py-24">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#D5B56A]/10 blur-3xl" />

        <div className="relative mx-auto max-w-4xl">
          <ScrollReveal direction="up">
            <div className="mb-12 text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D5B56A]">
                CCI Registration Portal
              </p>

              <h1 className="mt-5 text-3xl font-black sm:text-5xl">
                Participant Registration
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">
                Complete the registration form below with your correct
                information. Fields marked with an asterisk are required.
              </p>
            </div>
          </ScrollReveal>

          {programmes.length === 0 ? (
            <ScrollReveal direction="up" delay={2}>
              <div className="cci-card rounded-3xl border border-white/10 bg-[#1C1420] p-10 text-center">
                <h2 className="text-xl font-bold">
                  No Open Programmes Available
                </h2>

                <p className="mt-4 text-sm leading-7 text-slate-400">
                  There are currently no published programmes open for
                  registration. Please check back later.
                </p>

                <Link
                  href="/programmes"
                  className="cci-button mt-7 inline-flex rounded-xl bg-[#D5B56A] px-6 py-3.5 text-sm font-bold text-[#21150C] transition hover:bg-[#E8CC8B]"
                >
                  View Programmes
                </Link>
              </div>
            </ScrollReveal>
          ) : (
            <ScrollReveal direction="up" delay={1}>
              <RegistrationForm
                programmes={programmes}
                initialProgrammeSlug={programmeSlug ?? ""}
              />
            </ScrollReveal>
          )}
        </div>
      </section>

      <footer className="border-t border-[#D5B56A]/20 bg-[#160E17] px-5 py-8 sm:px-10">
        <div className="mx-auto max-w-7xl text-center text-sm text-slate-400">
          © {new Date().getFullYear()} Covenant Chapel International (CCI).
          All rights reserved.
        </div>
      </footer>
    </main>
  );
}
