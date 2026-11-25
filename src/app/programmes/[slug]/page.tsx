
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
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
  if (!date) return "To be announced";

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
      return "border-emerald-500/20 bg-emerald-500/10 text-emerald-400";
    case "closed":
      return "border-red-500/20 bg-red-500/10 text-red-400";
    case "completed":
      return "border-slate-500/20 bg-slate-500/10 text-slate-400";
    default:
      return "border-amber-500/20 bg-amber-500/10 text-amber-400";
  }
}

export default async function ProgrammeDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("programmes")
    .select(
      "id, title, slug, description, venue, event_date, registration_deadline, participant_limit, status"
    )
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to load programme: ${error.message}`);
  }

  if (!data) {
    notFound();
  }

  const programme = data as Programme;

  const deadlinePassed =
    programme.registration_deadline !== null &&
    new Date(programme.registration_deadline).getTime() < Date.now();

  const canRegister =
    programme.status === "active" && !deadlinePassed;

  return (
    <main className="min-h-screen bg-[#100B12] text-white">
      <header className="border-b border-[#D5B56A]/20 bg-[#160E17]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-10">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/images/cci-logo.png"
              alt="Covenant Chapel International logo"
              width={54}
              height={54}
              className="rounded-full object-contain transition-transform duration-500 hover:scale-110"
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
            All Programmes
          </Link>
        </div>
      </header>

      <section className="relative overflow-hidden px-5 py-16 sm:px-10 sm:py-24">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#D5B56A]/10 blur-3xl" />

        <div className="relative mx-auto max-w-4xl">
          <ScrollReveal direction="left">
            <Link
              href="/programmes"
              className="cci-link text-sm font-medium text-[#D5B56A] transition hover:text-[#E8CC8B]"
            >
              ← Back to Programmes
            </Link>
          </ScrollReveal>

          <ScrollReveal direction="up" delay={1}>
            <div className="mt-10">
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D5B56A]">
                CCI Programme Details
              </p>

              <h1 className="mt-5 text-3xl font-black leading-tight sm:text-5xl">
                {programme.title}
              </h1>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <span
                  className={`rounded-full border px-4 py-2 text-xs font-semibold capitalize ${statusStyle(
                    programme.status
                  )}`}
                >
                  {programme.status.replace("_", " ")}
                </span>

                <span className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-300">
                  Published Programme
                </span>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="up" delay={2}>
            <div className="cci-card mt-12 rounded-3xl border border-white/10 bg-[#1C1420] p-7 sm:p-10">
              <h2 className="text-xl font-bold">About This Programme</h2>

              <div className="mt-5 whitespace-pre-line text-sm leading-8 text-slate-300 sm:text-base">
                {programme.description ||
                  "Further information about this programme will be announced soon."}
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="up" delay={3}>
            <div className="cci-card mt-8 rounded-3xl border border-white/10 bg-[#1C1420] p-7 sm:p-10">
              <h2 className="text-xl font-bold">Programme Information</h2>

              <div className="mt-7 grid gap-7 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Event Date
                  </p>
                  <p className="mt-2 font-semibold text-slate-200">
                    {formatDate(programme.event_date)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Venue
                  </p>
                  <p className="mt-2 font-semibold text-slate-200">
                    {programme.venue || "To be announced"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Registration Deadline
                  </p>
                  <p className="mt-2 font-semibold text-slate-200">
                    {formatDate(programme.registration_deadline)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Participant Limit
                  </p>
                  <p className="mt-2 font-semibold text-slate-200">
                    {programme.participant_limit
                      ? programme.participant_limit.toLocaleString("en-NG")
                      : "No limit specified"}
                  </p>
                </div>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="up" delay={4}>
            <div className="cci-card mt-8 rounded-3xl border border-[#D5B56A]/20 bg-[#D5B56A]/5 p-7 sm:p-10">
              <h2 className="text-xl font-bold">Ready to Participate?</h2>

              <p className="mt-3 text-sm leading-7 text-slate-400">
                Review the programme information carefully before proceeding
                with your registration.
              </p>

              {canRegister ? (
                <Link
                  href={`/register?programme=${encodeURIComponent(programme.slug)}`}
                  className="cci-button mt-7 inline-flex w-full items-center justify-center rounded-xl bg-[#D5B56A] px-6 py-4 text-sm font-bold text-[#21150C] transition hover:bg-[#E8CC8B] sm:w-auto"
                >
                  Register for This Programme →
                </Link>
              ) : (
                <div className="mt-7 rounded-xl border border-white/10 bg-white/5 px-5 py-4">
                  <p className="text-sm font-semibold text-amber-400">
                    Registration is currently unavailable.
                  </p>
                  <p className="mt-2 text-xs leading-6 text-slate-400">
                    This programme may not be open for registration, or its
                    registration deadline may have passed.
                  </p>
                </div>
              )}
            </div>
          </ScrollReveal>
        </div>
      </section>

      <footer className="border-t border-[#D5B56A]/20 bg-[#160E17] px-5 py-8 sm:px-10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 text-sm text-slate-400 sm:flex-row">
          <p>
            © {new Date().getFullYear()} Covenant Chapel International (CCI).
            All rights reserved.
          </p>

          <Link
            href="/programmes"
            className="cci-link transition hover:text-[#D5B56A]"
          >
            Browse Programmes
          </Link>
        </div>
      </footer>
    </main>
  );
}
