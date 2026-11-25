
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import RegistrationQRCode from "./RegistrationQRCode";
import ScrollReveal from "@/components/ScrollReveal";

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

type ProgrammeAnswer = {
  answer: unknown;
  programme_questions: {
    question: string;
    input_type: string;
  } | null;
};

function formatAnswer(value: unknown): string {
  if (value === null || value === undefined) {
    return "No answer provided";
  }

  if (Array.isArray(value)) {
    return value.length > 0
      ? value.map((item) => String(item)).join(", ")
      : "No answer provided";
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  const formatted = String(value).trim();

  return formatted || "No answer provided";
}

export default async function RegistrationDetailsPage({
  params,
}: Props) {
  await requireAdmin();

  const { id } = await params;

  // Reject invalid IDs before sending them to Supabase.
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidPattern.test(id)) {
    notFound();
  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "admin_get_registration_details",
    {
      p_registration_id: id,
    }
  );

  if (error) {
    throw new Error(
      `Unable to load participant details: ${error.message}`
    );
  }

  const registration = data?.[0];

  if (!registration) {
    notFound();
  }

  // Load submitted answers for this registration.
  const { data: answerData, error: answerError } = await supabase
    .from("registration_answers")
    .select(
      "answer, programme_questions!registration_answers_question_id_fkey(question, input_type)"
    )
    .eq("registration_id", id)
    .order("created_at", { ascending: true });

  if (answerError) {
    throw new Error(
      `Unable to load programme answers: ${answerError.message}`
    );
  }

  const programmeAnswers =
    (answerData ?? []) as unknown as ProgrammeAnswer[];

  const details = [
    { label: "Full Name", value: registration.full_name },
    { label: "Gender", value: registration.gender },
    { label: "Date of Birth", value: registration.date_of_birth },
    { label: "Phone Number", value: registration.phone },
    { label: "Email Address", value: registration.email },
    { label: "Country", value: registration.country },
    { label: "State", value: registration.state_name },
    { label: "Local Government Area", value: registration.lga_name },
    { label: "Settlement", value: registration.settlement_name },
    {
      label: "Residential Address",
      value: registration.residential_address,
    },
  ];

  const programmeDetails = [
    { label: "Programme", value: registration.programme_title },
    { label: "Venue", value: registration.programme_venue },
    {
      label: "Event Date",
      value: registration.programme_event_date
        ? new Date(
            registration.programme_event_date
          ).toLocaleString("en-NG", {
            dateStyle: "long",
            timeStyle: "short",
          })
        : null,
    },
  ];

  const statusStyles: Record<string, string> = {
    confirmed: "bg-emerald-500/10 text-emerald-300",
    pending: "bg-amber-500/10 text-amber-300",
    cancelled: "bg-red-500/10 text-red-300",
  };

  return (
    <main className="cci-page-enter min-h-screen bg-[#100B12] px-5 py-10 text-white sm:px-10">
      <div className="mx-auto max-w-6xl">
        <ScrollReveal direction="left">
          <Link
            href="/admin/registrations"
            className="cci-link inline-block text-sm text-[#D5B56A] transition-colors duration-300 hover:text-[#E8CC8B]"
          >
            ← Back to Registration Management
          </Link>
        </ScrollReveal>

        <ScrollReveal direction="up" delay={1}>
          <div className="mt-8 flex flex-wrap items-start justify-between gap-5">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D5B56A]">
                COVENANT CHAPEL INTERNATIONAL (CCI) Administration
              </p>

              <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
                Participant Details
              </h1>

              <p className="mt-3 text-slate-400">
                Complete registration and participant information.
              </p>
            </div>

            <div className="cci-card rounded-2xl border border-[#D5B56A]/20 bg-[#1C1420] p-5 transition duration-300">
              <p className="text-xs text-slate-400">
                Registration Code
              </p>

              <p className="mt-2 text-lg font-black text-[#D5B56A]">
                {registration.registration_code}
              </p>

              <span
                className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-bold capitalize ${
                  statusStyles[registration.registration_status] ??
                  "bg-slate-700 text-white"
                }`}
              >
                {registration.registration_status}
              </span>
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal direction="up" delay={2}>
          <div className="mt-8">
            <RegistrationQRCode
              registrationCode={registration.registration_code}
              participantName={registration.full_name}
            />
          </div>
        </ScrollReveal>

        {/* PERSONAL INFORMATION */}
        <ScrollReveal direction="up" delay={1}>
          <section className="cci-card mt-10 rounded-3xl border border-white/10 bg-[#1C1420] p-6 transition duration-300 sm:p-8">
            <h2 className="text-xl font-bold">
              Personal Information
            </h2>

            <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {details.map((item) => (
                <div
                  key={item.label}
                  className="transition duration-300 hover:translate-x-1"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {item.label}
                  </p>

                  <p className="mt-2 break-words text-sm font-medium text-slate-200">
                    {item.value || "Not provided"}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </ScrollReveal>

        {/* PROGRAMME INFORMATION */}
        <ScrollReveal direction="up" delay={2}>
          <section className="cci-card mt-7 rounded-3xl border border-white/10 bg-[#1C1420] p-6 transition duration-300 sm:p-8">
            <h2 className="text-xl font-bold">
              Programme Information
            </h2>

            <div className="mt-7 grid gap-6 sm:grid-cols-2">
              {programmeDetails.map((item) => (
                <div
                  key={item.label}
                  className="transition duration-300 hover:translate-x-1"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {item.label}
                  </p>

                  <p className="mt-2 text-sm font-medium text-slate-200">
                    {item.value || "Not provided"}
                  </p>
                </div>
              ))}
            </div>

            {registration.programme_description && (
              <div className="mt-7 border-t border-white/10 pt-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Programme Description
                </p>

                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-300">
                  {registration.programme_description}
                </p>
              </div>
            )}
          </section>
        </ScrollReveal>

        {/* PROGRAMME QUESTIONS AND ANSWERS */}
        <ScrollReveal direction="up" delay={3}>
          <section className="cci-card mt-7 rounded-3xl border border-[#D5B56A]/20 bg-[#1C1420] p-6 transition duration-300 sm:p-8">
            <h2 className="text-xl font-bold">
              Programme Questions & Answers
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-400">
              Additional information submitted by the participant
              for this programme.
            </p>

            {programmeAnswers.length === 0 ? (
              <div className="mt-7 rounded-2xl border border-white/10 bg-[#100B12] p-6">
                <p className="text-sm font-medium text-slate-300">
                  No additional programme answers found.
                </p>

                <p className="mt-2 text-xs leading-6 text-slate-500">
                  Answers will appear here when the participant
                  submits responses to configured programme questions.
                </p>
              </div>
            ) : (
              <div className="mt-7 space-y-5">
                {programmeAnswers.map((item, index) => (
                  <div
                    key={index}
                    className="rounded-2xl border border-white/10 bg-[#100B12] p-5 transition duration-300 hover:border-[#D5B56A]/30 hover:shadow-[0_0_18px_rgba(213,181,106,0.08)]"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#D5B56A]">
                      Question {index + 1}
                    </p>

                    <h3 className="mt-3 text-sm font-bold leading-6 text-slate-200">
                      {item.programme_questions?.question ??
                        "Programme question"}
                    </h3>

                    <div className="mt-4 border-t border-white/10 pt-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Participant's Answer
                      </p>

                      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-slate-300">
                        {formatAnswer(item.answer)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </ScrollReveal>

        {/* REGISTRATION RECORD */}
        <ScrollReveal direction="up" delay={4}>
          <section className="cci-card mt-7 rounded-3xl border border-white/10 bg-[#1C1420] p-6 transition duration-300 sm:p-8">
            <h2 className="text-xl font-bold">
              Registration Record
            </h2>

            <div className="mt-7 grid gap-6 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Registration Date
                </p>

                <p className="mt-2 text-sm text-slate-200">
                  {new Date(
                    registration.registered_at
                  ).toLocaleString("en-NG", {
                    dateStyle: "long",
                    timeStyle: "short",
                  })}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Consent Given
                </p>

                <p className="mt-2 text-sm text-slate-200">
                  {registration.consent_given ? "Yes" : "No"}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Consent Date
                </p>

                <p className="mt-2 text-sm text-slate-200">
                  {registration.consent_at
                    ? new Date(
                        registration.consent_at
                      ).toLocaleString("en-NG", {
                        dateStyle: "long",
                        timeStyle: "short",
                      })
                    : "Not recorded"}
                </p>
              </div>
            </div>
          </section>
        </ScrollReveal>
      </div>
    </main>
  );
}
