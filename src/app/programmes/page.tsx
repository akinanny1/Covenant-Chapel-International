
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ScrollReveal from "@/components/ScrollReveal";

export const instant = false;

type Programme = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  venue: string | null;
  event_date: string | null;
  registration_deadline: string | null;
  participant_limit: number | null;
  status: string;
};

function formatDate(date: string | null) {
  if (!date) return "Date to be announced";

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(new Date(date));
}

function statusStyle(status: string) {
  switch (status) {
    case "active":
      return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
    case "closed":
      return "bg-red-500/10 text-red-400 border-red-500/20";
    case "completed":
      return "bg-slate-500/10 text-slate-400 border-slate-500/20";
    default:
      return "bg-amber-500/10 text-amber-400 border-amber-500/20";
  }
}

export default async function ProgrammesPage() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("programmes")
    .select(
      "id, title, slug, description, venue, event_date, registration_deadline, participant_limit, status"
    )
    .eq("published", true)
    .order("event_date", {
      ascending: true,
      nullsFirst: false,
    });

  if (error) {
    console.error("Programme loading error:", error.message);
  }

  const programmes = (data ?? []) as Programme[];

  return (
    <main className="min-h-screen bg-[#100B12] text-white">
      {/* HEADER */}
      <header className="border-b border-[#D5B56A]/20 bg-[#160E17]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-10">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/images/cci-logo.png"
              alt="Covenant Chapel International logo"
              width={54}
              height={54}
              className="rounded-full object-contain transition duration-300 hover:scale-105"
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
            href="/register"
            className="cci-button rounded-full bg-[#D5B56A] px-5 py-2.5 text-sm font-bold text-[#21150C] transition hover:bg-[#E8CC8B]"
          >
            Register
          </Link>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden px-5 py-20 sm:px-10 sm:py-28">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#D5B56A]/10 blur-3xl" />

        <ScrollReveal direction="up">
          <div className="relative mx-auto max-w-7xl">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#D5B56A]">
              CCI · Faith · Fellowship · Purpose
            </p>

            <h1 className="mt-5 max-w-3xl text-4xl font-black leading-tight sm:text-6xl">
              Discover Our Events and Programmes
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
              Explore Covenant Chapel International programmes, upcoming events
              and registration opportunities. Find a programme and view its
              details to get started.
            </p>
          </div>
        </ScrollReveal>
      </section>

      {/* PROGRAMMES SECTION */}
      <section className="px-5 pb-24 sm:px-10">
        <div className="mx-auto max-w-7xl">
          <ScrollReveal direction="up" className="mb-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-[#D5B56A]">
                  Explore CCI
                </p>

                <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                  Published Programmes
                </h2>
              </div>

              <p className="text-sm text-slate-400">
                {programmes.length}{" "}
                {programmes.length === 1 ? "programme" : "programmes"} available
              </p>
            </div>
          </ScrollReveal>

          {error ? (
            <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
              <h3 className="text-lg font-bold text-red-400">
                Unable to load programmes
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                Please refresh the page or try again later.
              </p>
            </div>
          ) : programmes.length === 0 ? (
            <ScrollReveal direction="up">
              <div className="rounded-3xl border border-white/10 bg-[#1C1420] px-6 py-16 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D5B56A]/10 text-3xl">
                  📅
                </div>

                <h3 className="mt-6 text-xl font-bold">
                  No published programmes yet
                </h3>

                <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-400">
                  There are currently no published programmes. Please check
                  back later for upcoming events and registration opportunities.
                </p>
              </div>
            </ScrollReveal>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {programmes.map((programme, index) => (
                <ScrollReveal
                  key={programme.id}
                  direction="up"
                  delay={(index % 6) as 0 | 1 | 2 | 3 | 4 | 5}
                  className="h-full"
                >
                  <article className="cci-card group flex h-full flex-col rounded-3xl border border-white/10 bg-[#1C1420] p-7 transition duration-300 hover:border-[#D5B56A]/50 hover:bg-[#241A28]">
                    <div className="flex items-center justify-between gap-3">
                      <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                        CCI Programme
                      </span>

                      <span
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${statusStyle(
                          programme.status
                        )}`}
                      >
                        {programme.status.replace("_", " ")}
                      </span>
                    </div>

                    <h3 className="mt-7 text-xl font-bold leading-snug transition group-hover:text-[#D5B56A]">
                      {programme.title}
                    </h3>

                    <p className="mt-4 flex-1 text-sm leading-7 text-slate-400">
                      {programme.description ||
                        "View the programme details to learn more about this event."}
                    </p>

                    <div className="mt-7 space-y-4 border-t border-white/10 pt-6">
                      <div className="flex items-start gap-3">
                        <span className="text-lg">📅</span>

                        <div>
                          <p className="text-xs text-slate-500">Event date</p>

                          <p className="mt-1 text-sm font-medium text-slate-200">
                            {formatDate(programme.event_date)}
                          </p>
                        </div>
                      </div>

                      {programme.venue && (
                        <div className="flex items-start gap-3">
                          <span className="text-lg">📍</span>

                          <div>
                            <p className="text-xs text-slate-500">Venue</p>

                            <p className="mt-1 text-sm font-medium text-slate-200">
                              {programme.venue}
                            </p>
                          </div>
                        </div>
                      )}

                      {programme.registration_deadline && (
                        <div className="flex items-start gap-3">
                          <span className="text-lg">⏳</span>

                          <div>
                            <p className="text-xs text-slate-500">
                              Registration deadline
                            </p>

                            <p className="mt-1 text-sm font-medium text-slate-200">
                              {formatDate(programme.registration_deadline)}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    <Link
                      href={`/programmes/${programme.slug}`}
                      className="cci-button mt-8 flex w-full items-center justify-center rounded-xl bg-[#D5B56A] px-5 py-3.5 text-sm font-bold text-[#21150C] transition hover:bg-[#E8CC8B]"
                    >
                      View Programme Details
                      <span className="ml-2">→</span>
                    </Link>
                  </article>
                </ScrollReveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#D5B56A]/20 bg-[#160E17] px-5 py-8 sm:px-10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 text-sm text-slate-400 sm:flex-row">
          <p>
            © {new Date().getFullYear()} Covenant Chapel International (CCI).
            All rights reserved.
          </p>

          <Link
            href="/"
            className="cci-link transition hover:text-[#D5B56A]"
          >
            Back to Homepage
          </Link>
        </div>
      </footer>
    </main>
  );
}
