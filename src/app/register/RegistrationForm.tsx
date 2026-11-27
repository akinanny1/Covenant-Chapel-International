
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { QRCodeSVG } from "qrcode.react";

type Programme = {
  id: string;
  title: string;
  slug: string;
};

type State = {
  id: string;
  name: string;
};

type LGA = {
  id: string;
  name: string;
  state_id: string;
};

type Settlement = {
  id: string;
  name: string;
  settlement_type: string;
  lga_id: string;
};

type ProgrammeQuestion = {
  id: string;
  question: string;
  input_type:
    | "text"
    | "textarea"
    | "number"
    | "date"
    | "select"
    | "radio"
    | "checkbox";
  options: string[];
  required: boolean;
  sort_order: number;
};

type AnswerValue = string | string[];

type RegistrationFormProps = {
  programmes: Programme[];
  initialProgrammeSlug: string;
};

export default function RegistrationForm({
  programmes,
  initialProgrammeSlug,
}: RegistrationFormProps) {
  const supabase = createClient();

  const [programmeId, setProgrammeId] = useState(
    programmes.find((item) => item.slug === initialProgrammeSlug)?.id ?? ""
  );

  const [states, setStates] = useState<State[]>([]);
  const [lgas, setLgas] = useState<LGA[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);

  const [questions, setQuestions] = useState<ProgrammeQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  const [stateId, setStateId] = useState("");
  const [lgaId, setLgaId] = useState("");
  const [settlementId, setSettlementId] = useState("");

  const [loadingStates, setLoadingStates] = useState(true);
  const [loadingLgas, setLoadingLgas] = useState(false);
  const [loadingSettlements, setLoadingSettlements] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [success, setSuccess] = useState<{
    code: string;
    programme: string;
  } | null>(null);

  const [form, setForm] = useState({
    fullName: "",
    gender: "",
    dateOfBirth: "",
    phone: "",
    email: "",
    address: "",
    referralSource: "",
    consent: false,
  });

  // Load verified Nigerian states.
  useEffect(() => {
    async function loadStates() {
      setLoadingStates(true);

      const { data, error } = await supabase
        .from("states")
        .select("id, name")
        .eq("is_verified", true)
        .order("name");

      if (error) {
        setError("Unable to load states. Please refresh the page.");
      } else {
        setStates(data ?? []);
      }

      setLoadingStates(false);
    }

    loadStates();
  }, []);

  // Load custom questions whenever the selected programme changes.
  useEffect(() => {
    let active = true;

    async function loadQuestions() {
      setQuestions([]);
      setAnswers({});
      setError("");

      if (!programmeId) {
        setLoadingQuestions(false);
        return;
      }

      setLoadingQuestions(true);

      const { data, error } = await supabase
        .from("programme_questions")
        .select(
          "id, question, input_type, options, required, sort_order"
        )
        .eq("programme_id", programmeId)
        .order("sort_order", { ascending: true });

      if (!active) return;

      if (error) {
        setError("Unable to load programme questions. Please try again.");
        setQuestions([]);
      } else {
        setQuestions((data ?? []) as ProgrammeQuestion[]);
      }

      setLoadingQuestions(false);
    }

    loadQuestions();

    return () => {
      active = false;
    };
  }, [programmeId]);

  async function handleStateChange(value: string) {
    setStateId(value);
    setLgaId("");
    setSettlementId("");
    setLgas([]);
    setSettlements([]);

    if (!value) return;

    setLoadingLgas(true);

    const { data, error } = await supabase
      .from("lgas")
      .select("id, name, state_id")
      .eq("state_id", value)
      .eq("is_verified", true)
      .order("name");

    if (error) {
      setError("Unable to load Local Government Areas.");
    } else {
      setLgas(data ?? []);
    }

    setLoadingLgas(false);
  }

  async function handleLgaChange(value: string) {
    setLgaId(value);
    setSettlementId("");
    setSettlements([]);

    if (!value) return;

    setLoadingSettlements(true);

    const { data, error } = await supabase
      .from("settlements")
      .select("id, name, settlement_type, lga_id")
      .eq("lga_id", value)
      .eq("is_verified", true)
      .order("name");

    if (error) {
      setError("Unable to load settlements.");
    } else {
      setSettlements(data ?? []);
    }

    setLoadingSettlements(false);
  }

  function updateField(
    field: keyof typeof form,
    value: string | boolean
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function updateAnswer(
    questionId: string,
    value: AnswerValue
  ) {
    setAnswers((previous) => ({
      ...previous,
      [questionId]: value,
    }));
  }

  function isAnswerEmpty(value: AnswerValue | undefined) {
    if (value === undefined) return true;

    if (Array.isArray(value)) {
      return value.length === 0;
    }

    return value.trim() === "";
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess(null);

    if (!programmeId) {
      setError("Please select a programme.");
      return;
    }

    if (loadingQuestions) {
      setError("Please wait while programme questions are loading.");
      return;
    }

    if (!stateId || !lgaId) {
      setError("Please select your state and Local Government Area.");
      return;
    }

    if (!form.email.trim()) {
      setError(
        "Please enter your email address to receive your registration confirmation."
      );
      return;
    }

    if (!form.consent) {
      setError("You must agree to the registration consent.");
      return;
    }

    // Validate all required custom questions.
    const unansweredQuestion = questions.find(
      (question) =>
        question.required && isAnswerEmpty(answers[question.id])
    );

    if (unansweredQuestion) {
      setError(
        `Please answer the required question: ${unansweredQuestion.question}`
      );
      return;
    }

    setSubmitting(true);

    try {
      const selectedProgramme = programmes.find(
        (item) => item.id === programmeId
      );

      // Prepare answers for the secure database function.
      const submittedAnswers = questions.map((question) => ({
        question_id: question.id,
        answer:
          answers[question.id] ??
          (question.input_type === "checkbox" ? [] : ""),
      }));

      const { data, error } = await supabase.rpc(
        "submit_public_registration_with_answers",
        {
          p_programme_id: programmeId,
          p_full_name: form.fullName.trim(),
          p_gender: form.gender || null,
          p_date_of_birth: form.dateOfBirth || null,
          p_phone: form.phone.trim(),
          p_email: form.email.trim() || null,
          p_state_id: stateId,
          p_lga_id: lgaId,
          p_settlement_id: settlementId || null,
          p_residential_address: form.address.trim() || null,
          p_consent_given: form.consent,
          p_answers: submittedAnswers,
          p_referral_source: form.referralSource,
        }
      );

      if (error) {
        throw new Error(error.message);
      }

      const result = data?.[0];

      if (!result?.registration_code) {
        throw new Error(
          "Registration was submitted, but a confirmation code was not returned. Please contact the administrator before submitting again."
        );
      }

      setSuccess({
        code: result.registration_code,
        programme:
          result.programme_title ||
          selectedProgramme?.title ||
          "Selected programme",
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete registration. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-white/10 bg-[#100B12] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-[#D5B56A] focus:ring-1 focus:ring-[#D5B56A]/30";

  const labelClass = "text-sm font-semibold text-slate-200";

  // Download the participant's QR code as a PNG image.
  function downloadQRCode() {
    const svg = document.getElementById("participant-qr-code");

    if (!svg) {
      alert("QR code could not be found. Please refresh and try again.");
      return;
    }

    const svgData = new XMLSerializer().serializeToString(svg);

    const svgBlob = new Blob([svgData], {
      type: "image/svg+xml;charset=utf-8",
    });

    const url = URL.createObjectURL(svgBlob);
    const image = new Image();

    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 660;
      canvas.height = 660;

      const context = canvas.getContext("2d");

      if (!context) {
        URL.revokeObjectURL(url);
        alert("Unable to generate the QR code image.");
        return;
      }

      context.fillStyle = "#FFFFFF";
      context.fillRect(0, 0, 660, 660);

      context.drawImage(image, 0, 0, 660, 660);

      const downloadLink = document.createElement("a");

      downloadLink.download = `CCI-QR-${success?.code ?? "registration"}.png`;
      downloadLink.href = canvas.toDataURL("image/png");

      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();

      URL.revokeObjectURL(url);
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      alert("Unable to download the QR code. Please try again.");
    };

    image.src = url;
  }

  // Registration success screen.
  if (success) {
    return (
      <div className="rounded-3xl border border-emerald-500/20 bg-emerald-500/5 p-8 text-center sm:p-12 print:border-0 print:bg-white print:text-black">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/10 text-4xl text-emerald-400 print:text-emerald-600">
          ✓
        </div>

        <p className="mt-7 text-sm font-semibold uppercase tracking-[0.2em] text-emerald-400 print:text-emerald-700">
          Registration Successful
        </p>

        <h2 className="mt-4 text-2xl font-black sm:text-3xl">
          Thank You for Registering!
        </h2>

        <p className="mt-4 text-sm leading-7 text-slate-400 print:text-slate-700">
          Your registration for {success.programme} has been received.
          Keep your registration code and personal QR code safe.
        </p>

        <div className="mt-8 rounded-2xl border border-white/10 bg-[#100B12] p-6 print:border-slate-300 print:bg-white">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            Your Registration Code
          </p>

          <p className="mt-3 break-all text-2xl font-black tracking-wider text-emerald-400 print:text-emerald-700">
            {success.code}
          </p>
        </div>

        <div className="mx-auto mt-8 w-fit rounded-2xl bg-white p-5 shadow-lg print:shadow-none">
          <QRCodeSVG
            id="participant-qr-code"
            value={success.code}
            size={220}
            level="H"
            includeMargin
          />

          <p className="mt-3 text-center text-xs font-bold uppercase tracking-wider text-slate-700">
            Personal Attendance QR Code
          </p>
        </div>

        <p className="mt-5 text-xs leading-6 text-slate-500 print:text-slate-700">
          Present this QR code at the event entrance for attendance
          verification. Keep it accessible on your phone or print a copy.
        </p>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row print:hidden">
          <button
            type="button"
            onClick={downloadQRCode}
            className="rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-bold transition hover:bg-emerald-500"
          >
            Download QR Code
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-xl border border-emerald-500/40 px-6 py-3.5 text-sm font-bold text-emerald-400 transition hover:bg-emerald-500/10"
          >
            Print Confirmation
          </button>
        </div>

        <p className="mt-5 text-xs leading-6 text-slate-500 print:hidden">
          Please save your registration confirmation and QR code.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm leading-6 text-red-300">
          {error}
        </div>
      )}

      {/* PROGRAMME */}
      <section className="rounded-3xl border border-white/10 bg-[#1C1420] p-6 sm:p-8">
        <h2 className="text-xl font-bold">Programme Selection</h2>

        <p className="mt-2 text-sm text-slate-400">
          Select the programme you wish to participate in.
        </p>

        <div className="mt-6">
          <label className={labelClass}>Select Programme *</label>

          <select
            required
            value={programmeId}
            onChange={(event) => setProgrammeId(event.target.value)}
            className={inputClass}
          >
            <option value="">Choose a programme</option>

            {programmes.map((programme) => (
              <option
                key={programme.id}
                value={programme.id}
                className="bg-[#1C1420]"
              >
                {programme.title}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* CUSTOM PROGRAMME QUESTIONS */}
      {programmeId && (
        <section className="rounded-3xl border border-[#D5B56A]/20 bg-[#1C1420] p-6 sm:p-8">
          <h2 className="text-xl font-bold">Programme Questions</h2>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            Please provide the additional information requested for your
            selected programme. Questions marked with an asterisk are
            compulsory.
          </p>

          {loadingQuestions ? (
            <div className="mt-7 rounded-xl border border-white/10 bg-[#100B12] p-5 text-sm text-slate-400">
              Loading programme questions...
            </div>
          ) : questions.length === 0 ? (
            <div className="mt-7 rounded-xl border border-white/10 bg-[#100B12] p-5 text-sm text-slate-400">
              No additional questions have been configured for this
              programme.
            </div>
          ) : (
            <div className="mt-7 space-y-7">
              {questions.map((question, index) => (
                <div key={question.id}>
                  <label className={labelClass}>
                    {index + 1}. {question.question}
                    {question.required && (
                      <span className="ml-1 text-red-400">*</span>
                    )}
                  </label>

                  {question.input_type === "text" && (
                    <input
                      type="text"
                      required={question.required}
                      value={
                        typeof answers[question.id] === "string"
                          ? (answers[question.id] as string)
                          : ""
                      }
                      onChange={(event) =>
                        updateAnswer(question.id, event.target.value)
                      }
                      placeholder="Enter your answer"
                      className={inputClass}
                    />
                  )}

                  {question.input_type === "textarea" && (
                    <textarea
                      rows={4}
                      required={question.required}
                      value={
                        typeof answers[question.id] === "string"
                          ? (answers[question.id] as string)
                          : ""
                      }
                      onChange={(event) =>
                        updateAnswer(question.id, event.target.value)
                      }
                      placeholder="Enter your answer"
                      className={inputClass}
                    />
                  )}

                  {question.input_type === "number" && (
                    <input
                      type="number"
                      step="any"
                      required={question.required}
                      value={
                        typeof answers[question.id] === "string"
                          ? (answers[question.id] as string)
                          : ""
                      }
                      onChange={(event) =>
                        updateAnswer(question.id, event.target.value)
                      }
                      placeholder="Enter a number"
                      className={inputClass}
                    />
                  )}

                  {question.input_type === "date" && (
                    <input
                      type="date"
                      required={question.required}
                      value={
                        typeof answers[question.id] === "string"
                          ? (answers[question.id] as string)
                          : ""
                      }
                      onChange={(event) =>
                        updateAnswer(question.id, event.target.value)
                      }
                      className={inputClass}
                    />
                  )}

                  {question.input_type === "select" && (
                    <select
                      required={question.required}
                      value={
                        typeof answers[question.id] === "string"
                          ? (answers[question.id] as string)
                          : ""
                      }
                      onChange={(event) =>
                        updateAnswer(question.id, event.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="">Choose an option</option>

                      {question.options.map((option) => (
                        <option
                          key={option}
                          value={option}
                          className="bg-[#1C1420]"
                        >
                          {option}
                        </option>
                      ))}
                    </select>
                  )}

                  {question.input_type === "radio" && (
                    <div className="mt-4 space-y-3">
                      {question.options.map((option) => (
                        <label
                          key={option}
                          className="flex cursor-pointer items-center gap-3 text-sm text-slate-300"
                        >
                          <input
                            type="radio"
                            name={`question-${question.id}`}
                            required={question.required}
                            checked={answers[question.id] === option}
                            onChange={() =>
                              updateAnswer(question.id, option)
                            }
                            className="h-4 w-4 accent-[#D5B56A]"
                          />
                          {option}
                        </label>
                      ))}
                    </div>
                  )}

                  {question.input_type === "checkbox" && (
                    <div className="mt-4 space-y-3">
                      {question.options.map((option) => {
                        const selectedAnswers = Array.isArray(
                          answers[question.id]
                        )
                          ? (answers[question.id] as string[])
                          : [];

                        return (
                          <label
                            key={option}
                            className="flex cursor-pointer items-center gap-3 text-sm text-slate-300"
                          >
                            <input
                              type="checkbox"
                              checked={selectedAnswers.includes(option)}
                              onChange={(event) => {
                                const updatedAnswers = event.target.checked
                                  ? [...selectedAnswers, option]
                                  : selectedAnswers.filter(
                                      (item) => item !== option
                                    );

                                updateAnswer(question.id, updatedAnswers);
                              }}
                              className="h-4 w-4 accent-[#D5B56A]"
                            />
                            {option}
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* REFERRAL SOURCE */}
      <section className="rounded-3xl border border-[#D5B56A]/20 bg-[#1C1420] p-6 sm:p-8">
        <h2 className="text-xl font-bold">
          How Did You Hear About This Programme?
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-400">
          Please let us know how you found out about this programme.
        </p>

        <div className="mt-6">
          <label className={labelClass}>
            How did you hear about this programme? *
          </label>

          <select
            required
            value={form.referralSource}
            onChange={(event) =>
              updateField("referralSource", event.target.value)
            }
            className={inputClass}
          >
            <option value="">Select an option</option>
            <option value="Social Media">Social Media</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Church Announcement">Church Announcement</option>
            <option value="Friend or Family">Friend or Family</option>
            <option value="CCI Website">CCI Website</option>
            <option value="Google Search">Google Search</option>
            <option value="Email">Email</option>
            <option value="Flyer or Poster">Flyer or Poster</option>
            <option value="Radio or Television">Radio or Television</option>
            <option value="Previous CCI Programme">
              Previous CCI Programme
            </option>
            <option value="Other">Other</option>
          </select>
        </div>
      </section>

      {/* PERSONAL INFORMATION */}
      <section className="rounded-3xl border border-white/10 bg-[#1C1420] p-6 sm:p-8">
        <h2 className="text-xl font-bold">Personal Information</h2>

        <p className="mt-2 text-sm leading-6 text-slate-400">
          Please provide your personal details for programme registration.
        </p>

        <div className="mt-7 grid gap-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelClass}>Full Name *</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(event) =>
                updateField("fullName", event.target.value)
              }
              placeholder="Enter your full name"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Gender</label>
            <select
              value={form.gender}
              onChange={(event) =>
                updateField("gender", event.target.value)
              }
              className={inputClass}
            >
              <option value="">Select gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </div>

          <div>
            <label className={labelClass}>Date of Birth</label>
            <input
              type="date"
              value={form.dateOfBirth}
              onChange={(event) =>
                updateField("dateOfBirth", event.target.value)
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Phone Number *</label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(event) =>
                updateField("phone", event.target.value)
              }
              placeholder="Enter your phone number"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Email Address *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(event) =>
                updateField("email", event.target.value)
              }
              placeholder="Enter your email address"
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* LOCATION */}
      <section className="rounded-3xl border border-white/10 bg-[#1C1420] p-6 sm:p-8">
        <h2 className="text-xl font-bold">Residential Information</h2>

        <p className="mt-2 text-sm text-slate-400">
          Select your current residential location in Nigeria.
        </p>

        <div className="mt-7 grid gap-6 sm:grid-cols-2">
          <div>
            <label className={labelClass}>State *</label>
            <select
              required
              value={stateId}
              disabled={loadingStates}
              onChange={(event) =>
                handleStateChange(event.target.value)
              }
              className={inputClass}
            >
              <option value="">
                {loadingStates ? "Loading states..." : "Select state"}
              </option>

              {states.map((state) => (
                <option
                  key={state.id}
                  value={state.id}
                  className="bg-[#1C1420]"
                >
                  {state.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>
              Local Government Area *
            </label>
            <select
              required
              value={lgaId}
              disabled={!stateId || loadingLgas}
              onChange={(event) =>
                handleLgaChange(event.target.value)
              }
              className={inputClass}
            >
              <option value="">
                {loadingLgas ? "Loading LGAs..." : "Select LGA"}
              </option>

              {lgas.map((lga) => (
                <option
                  key={lga.id}
                  value={lga.id}
                  className="bg-[#1C1420]"
                >
                  {lga.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className={labelClass}>
              Town / Village / Community
            </label>
            <select
              value={settlementId}
              disabled={!lgaId || loadingSettlements}
              onChange={(event) =>
                setSettlementId(event.target.value)
              }
              className={inputClass}
            >
              <option value="">
                {loadingSettlements
                  ? "Loading settlements..."
                  : "Select settlement (optional)"}
              </option>

              {settlements.map((settlement) => (
                <option
                  key={settlement.id}
                  value={settlement.id}
                  className="bg-[#1C1420]"
                >
                  {settlement.name} — {settlement.settlement_type}
                </option>
              ))}
            </select>

            {lgaId &&
              !loadingSettlements &&
              settlements.length === 0 && (
                <p className="mt-2 text-xs text-slate-500">
                  No verified settlements are currently available for
                  this LGA. You can continue without selecting one.
                </p>
              )}
          </div>

          <div className="sm:col-span-2">
            <label className={labelClass}>
              Residential Address
            </label>
            <textarea
              rows={3}
              value={form.address}
              onChange={(event) =>
                updateField("address", event.target.value)
              }
              placeholder="Enter your street address or residential description"
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* CONSENT */}
      <section className="rounded-3xl border border-white/10 bg-[#1C1420] p-6 sm:p-8">
        <h2 className="text-xl font-bold">Declaration and Consent</h2>

        <label className="mt-6 flex cursor-pointer items-start gap-4">
          <input
            type="checkbox"
            required
            checked={form.consent}
            onChange={(event) =>
              updateField("consent", event.target.checked)
            }
            className="mt-1 h-5 w-5 shrink-0 accent-[#D5B56A]"
          />

          <span className="text-sm leading-7 text-slate-400">
            I confirm that the information provided is accurate and
            complete. I consent to COVENANT CHAPEL INTERNATIONAL (CCI)
            collecting and processing my information for programme
            registration, administration and related communication in
            accordance with its privacy policy. *
          </span>
        </label>
      </section>

      {/* SUBMIT */}
      <div>
        <button
          type="submit"
          disabled={
            submitting ||
            loadingStates ||
            loadingQuestions
          }
          className="flex w-full items-center justify-center rounded-xl bg-[#D5B56A] px-6 py-4 text-sm font-bold text-[#21150C] transition hover:bg-[#E8CC8B] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting
            ? "Submitting Registration..."
            : "Submit Registration →"}
        </button>

        <p className="mt-4 text-center text-xs leading-6 text-slate-500">
          Please review your information carefully before submitting.
        </p>
      </div>
    </form>
  );
}
