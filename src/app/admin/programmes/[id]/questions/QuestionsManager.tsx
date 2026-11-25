
"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type QuestionType =
  | "text"
  | "textarea"
  | "number"
  | "date"
  | "select"
  | "radio"
  | "checkbox";

type ProgrammeQuestion = {
  id: string;
  programme_id: string;
  question: string;
  input_type: QuestionType;
  options: string[];
  required: boolean;
  sort_order: number;
  created_at: string;
};

type Props = {
  programmeId: string;
  initialQuestions: ProgrammeQuestion[];
};

const emptyForm = {
  question: "",
  input_type: "text" as QuestionType,
  options: "",
  required: false,
};

const questionTypes: { value: QuestionType; label: string }[] = [
  { value: "text", label: "Short Text" },
  { value: "textarea", label: "Long Text" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
  { value: "select", label: "Dropdown" },
  { value: "radio", label: "Single Choice" },
  { value: "checkbox", label: "Checkbox" },
];

export default function QuestionsManager({
  programmeId,
  initialQuestions,
}: Props) {
  const supabase = createClient();

  const [questions, setQuestions] =
    useState<ProgrammeQuestion[]>(initialQuestions);

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const needsOptions =
    form.input_type === "select" ||
    form.input_type === "radio" ||
    form.input_type === "checkbox";

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
    setError("");
  }

  function startEdit(question: ProgrammeQuestion) {
    setEditingId(question.id);

    setForm({
      question: question.question,
      input_type: question.input_type,
      options: Array.isArray(question.options)
        ? question.options.join("\n")
        : "",
      required: question.required,
    });

    setShowForm(true);
    setError("");
    setSuccess("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function refreshQuestions() {
    const { data, error } = await supabase
      .from("programme_questions")
      .select("*")
      .eq("programme_id", programmeId)
      .order("sort_order", { ascending: true });

    if (error) {
      setError(error.message);
      return;
    }

    setQuestions((data ?? []) as ProgrammeQuestion[]);
  }

  async function saveQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const questionText = form.question.trim();

      if (!questionText) {
        setError("Please enter a question.");
        return;
      }

      const options = needsOptions
        ? form.options
            .split("\n")
            .map((option) => option.trim())
            .filter(Boolean)
        : [];

      if (needsOptions && options.length < 2) {
        setError(
          "Please provide at least two answer options, one per line."
        );
        return;
      }

      const payload = {
        programme_id: programmeId,
        question: questionText,
        input_type: form.input_type,
        options,
        required: form.required,
        sort_order: editingId
          ? questions.find((item) => item.id === editingId)?.sort_order ?? 0
          : questions.length,
      };

      if (editingId) {
        const { error } = await supabase
          .from("programme_questions")
          .update({
            question: payload.question,
            input_type: payload.input_type,
            options: payload.options,
            required: payload.required,
          })
          .eq("id", editingId)
          .eq("programme_id", programmeId);

        if (error) {
          setError(error.message);
          return;
        }

        setSuccess("Question updated successfully.");
      } else {
        const { error } = await supabase
          .from("programme_questions")
          .insert(payload);

        if (error) {
          setError(error.message);
          return;
        }

        setSuccess("Question added successfully.");
      }

      resetForm();
      await refreshQuestions();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteQuestion(question: ProgrammeQuestion) {
    const confirmed = window.confirm(
      `Delete this question?\n\n"${question.question}"\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(question.id);
    setError("");
    setSuccess("");

    try {
      const { error } = await supabase
        .from("programme_questions")
        .delete()
        .eq("id", question.id)
        .eq("programme_id", programmeId);

      if (error) {
        setError(error.message);
        return;
      }

      setSuccess("Question deleted successfully.");
      setQuestions((current) =>
        current.filter((item) => item.id !== question.id)
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function moveQuestion(
    question: ProgrammeQuestion,
    direction: "up" | "down"
  ) {
    const currentIndex = questions.findIndex(
      (item) => item.id === question.id
    );

    const targetIndex =
      direction === "up" ? currentIndex - 1 : currentIndex + 1;

    if (targetIndex < 0 || targetIndex >= questions.length) return;

    const target = questions[targetIndex];

    const { error } = await supabase
      .from("programme_questions")
      .update({ sort_order: target.sort_order })
      .eq("id", question.id)
      .eq("programme_id", programmeId);

    if (error) {
      setError(error.message);
      return;
    }

    const { error: secondError } = await supabase
      .from("programme_questions")
      .update({ sort_order: question.sort_order })
      .eq("id", target.id)
      .eq("programme_id", programmeId);

    if (secondError) {
      setError(secondError.message);
      await refreshQuestions();
      return;
    }

    setQuestions((current) => {
      const next = [...current];
      [next[currentIndex], next[targetIndex]] = [
        next[targetIndex],
        next[currentIndex],
      ];
      return next;
    });

    setSuccess("Question order updated.");
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300"
        >
          {success}
        </div>
      )}

      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-[#1C1420] p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold">
            Custom Registration Questions
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            {questions.length} question(s) configured for this programme.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setForm(emptyForm);
              setEditingId(null);
              setShowForm(true);
              setError("");
              setSuccess("");
            }
          }}
          className="rounded-xl bg-[#D5B56A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#E8CC8B]"
        >
          {showForm ? "Close Form" : "+ Add Question"}
        </button>
      </section>

      {showForm && (
        <section className="rounded-2xl border border-blue-500/30 bg-[#1C1420] p-6">
          <h2 className="mb-6 text-xl font-semibold">
            {editingId ? "Edit Question" : "Create Registration Question"}
          </h2>

          <form onSubmit={saveQuestion} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Question
              </label>

              <textarea
                value={form.question}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    question: event.target.value,
                  }))
                }
                placeholder="Example: What is your occupation?"
                rows={3}
                maxLength={1000}
                required
                className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Answer Type
              </label>

              <select
                value={form.input_type}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    input_type: event.target.value as QuestionType,
                    options: "",
                  }))
                }
                className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none focus:border-blue-500"
              >
                {questionTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            {needsOptions && (
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Answer Options
                </label>

                <textarea
                  value={form.options}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      options: event.target.value,
                    }))
                  }
                  placeholder={"Option 1\nOption 2\nOption 3"}
                  rows={5}
                  required
                  className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none focus:border-blue-500"
                />

                <p className="mt-2 text-xs text-slate-500">
                  Enter one option per line. At least two options are required.
                </p>
              </div>
            )}

            <label className="flex items-center gap-3 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={form.required}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    required: event.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[#D5B56A]"
              />
              Make this question compulsory
            </label>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#D5B56A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#E8CC8B] disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Add Question"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="rounded-xl border border-slate-700 px-6 py-3 text-sm text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#1C1420]">
        <div className="border-b border-slate-800 p-6">
          <h2 className="text-xl font-semibold">
            Configured Questions
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            These questions will be used for this programme's registration.
          </p>
        </div>

        {questions.length === 0 ? (
          <div className="p-12 text-center">
            <h3 className="font-semibold">
              No custom questions yet
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              Click Add Question to create the first one.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {questions.map((question, index) => (
              <article key={question.id} className="space-y-4 p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-slate-800 px-3 py-1 text-xs text-slate-300">
                        Question {index + 1}
                      </span>

                      <span className="rounded-lg bg-blue-500/10 px-3 py-1 text-xs capitalize text-blue-300">
                        {question.input_type}
                      </span>

                      <span
                        className={`rounded-lg px-3 py-1 text-xs ${
                          question.required
                            ? "bg-red-500/10 text-red-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {question.required ? "Required" : "Optional"}
                      </span>
                    </div>

                    <h3 className="mt-3 break-words font-semibold text-white">
                      {question.question}
                    </h3>

                    {question.options?.length > 0 && (
                      <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-slate-400">
                        {question.options.map((option, optionIndex) => (
                          <li key={`${question.id}-${optionIndex}`}>
                            {option}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="flex flex-wrap items-start gap-2">
                    <button
                      type="button"
                      disabled={index === 0 || deletingId !== null}
                      onClick={() => moveQuestion(question, "up")}
                      className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                    >
                      ↑ Up
                    </button>

                    <button
                      type="button"
                      disabled={
                        index === questions.length - 1 ||
                        deletingId !== null
                      }
                      onClick={() => moveQuestion(question, "down")}
                      className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                    >
                      ↓ Down
                    </button>

                    <button
                      type="button"
                      disabled={deletingId !== null}
                      onClick={() => startEdit(question)}
                      className="rounded-lg border border-blue-500/30 px-3 py-2 text-xs text-blue-300 hover:bg-[#E8CC8B]/10"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      disabled={deletingId !== null}
                      onClick={() => deleteQuestion(question)}
                      className="rounded-lg border border-red-500/30 px-3 py-2 text-xs text-red-300 hover:bg-red-500/10 disabled:opacity-40"
                    >
                      {deletingId === question.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
