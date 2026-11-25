
"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type Programme = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  venue: string | null;
  event_date: string | null;
  registration_deadline: string | null;
  participant_limit: number | null;
  status: "draft" | "active" | "closed" | "completed";
  published: boolean;
  created_at: string;
};

type FormData = {
  title: string;
  slug: string;
  description: string;
  venue: string;
  eventDate: string;
  registrationDeadline: string;
  participantLimit: string;
};

const initialForm: FormData = {
  title: "",
  slug: "",
  description: "",
  venue: "",
  eventDate: "",
  registrationDeadline: "",
  participantLimit: "",
};

function formatDate(value: string | null) {
  if (!value) return "Not set";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Invalid date";

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function toDateTimeLocal(value: string | null) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60_000
  );

  return localDate.toISOString().slice(0, 16);
}

function statusStyle(status: Programme["status"]) {
  switch (status) {
    case "active":
      return "bg-emerald-500/10 text-emerald-400";
    case "closed":
      return "bg-amber-500/10 text-amber-400";
    case "completed":
      return "bg-blue-500/10 text-[#D5B56A]";
    default:
      return "bg-slate-700 text-slate-300";
  }
}

export default function ProgrammeManager({
  programmes: initialProgrammes,
}: {
  programmes: Programme[];
}) {
  const supabase = createClient();

  const [programmes, setProgrammes] = useState(initialProgrammes);
  const [form, setForm] = useState(initialForm);

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [updatingProgrammeId, setUpdatingProgrammeId] = useState<string | null>(
    null
  );

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingProgrammeId, setEditingProgrammeId] = useState<string | null>(
    null
  );

  function updateField(field: keyof FormData, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    if (field === "title") {
      const generatedSlug = value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      setForm((current) => ({
        ...current,
        title: value,
        slug: generatedSlug,
      }));
    }
  }

  async function refreshProgrammes() {
    setLoading(true);
    setError("");

    try {
      const { data, error } = await supabase
        .from("programmes")
        .select(
          "id, title, slug, description, venue, event_date, registration_deadline, participant_limit, status, published, created_at"
        )
        .order("created_at", { ascending: false });

      if (error) {
        setError(error.message);
        return;
      }

      setProgrammes(data ?? []);
    } finally {
      setLoading(false);
    }
  }

  async function saveProgramme(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const participantLimit = form.participantLimit
        ? Number(form.participantLimit)
        : null;

      if (
        participantLimit !== null &&
        (!Number.isInteger(participantLimit) || participantLimit <= 0)
      ) {
        setError("Participant limit must be a positive whole number.");
        return;
      }

      const eventDate = form.eventDate
        ? new Date(form.eventDate).toISOString()
        : null;

      const registrationDeadline = form.registrationDeadline
        ? new Date(form.registrationDeadline).toISOString()
        : null;

      if (
        eventDate &&
        registrationDeadline &&
        new Date(registrationDeadline) > new Date(eventDate)
      ) {
        setError(
          "Registration deadline cannot be later than the event date."
        );
        return;
      }

      if (editingProgrammeId) {
        const { error } = await supabase
          .from("programmes")
          .update({
            title: form.title.trim(),
            slug: form.slug.trim(),
            description: form.description.trim() || null,
            venue: form.venue.trim() || null,
            event_date: eventDate,
            registration_deadline: registrationDeadline,
            participant_limit: participantLimit,
          })
          .eq("id", editingProgrammeId);

        if (error) {
          setError(error.message);
          return;
        }

        setSuccess("Programme details updated successfully.");
      } else {
        const { error } = await supabase.rpc("admin_create_programme", {
          p_title: form.title.trim(),
          p_slug: form.slug.trim(),
          p_description: form.description,
          p_venue: form.venue,
          p_event_date: eventDate,
          p_registration_deadline: registrationDeadline,
          p_participant_limit: participantLimit,
        });

        if (error) {
          setError(error.message);
          return;
        }

        setSuccess(
          "Programme created successfully as an unpublished draft."
        );
      }

      setForm(initialForm);
      setEditingProgrammeId(null);
      setShowForm(false);

      await refreshProgrammes();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while creating the programme."
      );
    } finally {
      setSaving(false);
    }
  }

  function startEditProgramme(programme: Programme) {
    setError("");
    setSuccess("");
    setEditingProgrammeId(programme.id);
    setForm({
      title: programme.title,
      slug: programme.slug,
      description: programme.description ?? "",
      venue: programme.venue ?? "",
      eventDate: toDateTimeLocal(programme.event_date),
      registrationDeadline: toDateTimeLocal(
        programme.registration_deadline
      ),
      participantLimit:
        programme.participant_limit === null
          ? ""
          : String(programme.participant_limit),
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelProgrammeForm() {
    setShowForm(false);
    setEditingProgrammeId(null);
    setForm(initialForm);
    setError("");
  }

  async function updateProgrammeStatus(
    programme: Programme,
    newStatus: Programme["status"]
  ) {
    const confirmed = window.confirm(
      `Change "${programme.title}" status to ${newStatus.toUpperCase()}?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setUpdatingProgrammeId(programme.id);

    try {
      const { error } = await supabase.rpc(
        "admin_update_programme_status",
        {
          p_programme_id: programme.id,
          p_status: newStatus,
        }
      );

      if (error) {
        setError(error.message);
        return;
      }

      setSuccess(
        `"${programme.title}" has been marked as ${newStatus}.`
      );

      await refreshProgrammes();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update the programme status."
      );
    } finally {
      setUpdatingProgrammeId(null);
    }
  }

  async function updateProgrammePublication(
    programme: Programme,
    published: boolean
  ) {
    const action = published ? "PUBLISH" : "UNPUBLISH";

    const confirmed = window.confirm(
      `${action} "${programme.title}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setUpdatingProgrammeId(programme.id);

    try {
      const { error } = await supabase.rpc(
        "admin_update_programme_publication",
        {
          p_programme_id: programme.id,
          p_published: published,
        }
      );

      if (error) {
        setError(error.message);
        return;
      }

      setSuccess(
        `"${programme.title}" has been ${published ? "published" : "unpublished"} successfully.`
      );

      await refreshProgrammes();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update publication status."
      );
    } finally {
      setUpdatingProgrammeId(null);
    }
  }

  const publishedCount = programmes.filter(
    (programme) => programme.published
  ).length;

  const draftCount = programmes.filter(
    (programme) => programme.status === "draft"
  ).length;

  const activeCount = programmes.filter(
    (programme) => programme.status === "active"
  ).length;

  return (
    <div className="space-y-8">
      {/* FEEDBACK */}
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

      {/* STATISTICS */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Total Programmes",
            value: programmes.length,
            color: "text-white",
          },
          {
            label: "Published",
            value: publishedCount,
            color: "text-emerald-400",
          },
          {
            label: "Active",
            value: activeCount,
            color: "text-[#D5B56A]",
          },
          {
            label: "Drafts",
            value: draftCount,
            color: "text-amber-400",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-800 bg-[#1C1420] p-5"
          >
            <p className="text-sm text-slate-400">{item.label}</p>
            <p className={`mt-2 text-3xl font-bold ${item.color}`}>
              {item.value}
            </p>
          </div>
        ))}
      </section>

      {/* CREATE PROGRAMME HEADER */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-[#1C1420] p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-white">
            Manage Programmes
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Create and organize your events and programmes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (showForm) {
              cancelProgrammeForm();
            } else {
              setEditingProgrammeId(null);
              setForm(initialForm);
              setShowForm(true);
              setError("");
              setSuccess("");
            }
          }}
          className="rounded-xl bg-[#D5B56A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#E8CC8B]"
        >
          {showForm ? "Close Form" : "+ Create Programme"}
        </button>
      </section>

      {/* CREATE PROGRAMME FORM */}
      {showForm && (
        <section className="rounded-2xl border border-blue-500/30 bg-[#1C1420] p-6">
          <div className="mb-6">
            <p className="text-sm font-semibold uppercase tracking-wider text-[#D5B56A]">
              {editingProgrammeId ? "Edit Programme" : "New Programme"}
            </p>

            <h2 className="mt-2 text-xl font-semibold text-white">
              {editingProgrammeId ? "Update Programme Information" : "Programme Information"}
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              {editingProgrammeId
                ? "Update the programme details below. Status and publication are managed separately."
                : "New programmes are saved as unpublished drafts."}
            </p>
          </div>

          <form onSubmit={saveProgramme} className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Programme Title
                </label>

                <input
                  type="text"
                  value={form.title}
                  onChange={(event) =>
                    updateField("title", event.target.value)
                  }
                  placeholder="Enter programme title"
                  maxLength={200}
                  required
                  className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none placeholder:text-slate-600 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Programme Slug
                </label>

                <input
                  type="text"
                  value={form.slug}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      slug: event.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9-]/g, "-"),
                    }))
                  }
                  placeholder="programme-name"
                  required
                  className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none placeholder:text-slate-600 focus:border-blue-500"
                />

                <p className="mt-1 text-xs text-slate-500">
                  Used in the programme's public web address.
                </p>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Programme Description
              </label>

              <textarea
                value={form.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                placeholder="Describe the programme, its purpose and objectives..."
                rows={5}
                className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none placeholder:text-slate-600 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Venue
              </label>

              <input
                type="text"
                value={form.venue}
                onChange={(event) =>
                  updateField("venue", event.target.value)
                }
                placeholder="Enter programme venue or location"
                className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none placeholder:text-slate-600 focus:border-blue-500"
              />
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Event Date and Time
                </label>

                <input
                  type="datetime-local"
                  value={form.eventDate}
                  onChange={(event) =>
                    updateField("eventDate", event.target.value)
                  }
                  className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Registration Deadline
                </label>

                <input
                  type="datetime-local"
                  value={form.registrationDeadline}
                  onChange={(event) =>
                    updateField("registrationDeadline", event.target.value)
                  }
                  className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Participant Limit
              </label>

              <input
                type="number"
                min="1"
                step="1"
                value={form.participantLimit}
                onChange={(event) =>
                  updateField("participantLimit", event.target.value)
                }
                placeholder="Leave empty for unlimited registration"
                className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none placeholder:text-slate-600 focus:border-blue-500 md:max-w-md"
              />
            </div>

            <div className="flex flex-wrap gap-3 pt-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#D5B56A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#E8CC8B] disabled:opacity-50"
              >
                {saving
                  ? editingProgrammeId
                    ? "Saving Changes..."
                    : "Creating Programme..."
                  : editingProgrammeId
                    ? "Save Changes"
                    : "Create Programme"}
              </button>

              <button
                type="button"
                onClick={cancelProgrammeForm}
                disabled={saving}
                className="rounded-xl border border-slate-700 px-6 py-3 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* PROGRAMME LIST */}
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#1C1420]">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-800 p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-semibold text-white">
              All Programmes
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              View and manage all created programmes.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshProgrammes}
            disabled={loading || saving || updatingProgrammeId !== null}
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:border-blue-500 hover:text-[#D5B56A] disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh List"}
          </button>
        </div>

        {programmes.length === 0 ? (
          <div className="p-12 text-center">
            <h3 className="font-semibold text-white">
              No programmes created yet
            </h3>

            <p className="mt-2 text-sm text-slate-400">
              Use the Create Programme button to add your first programme.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {programmes.map((programme) => {
              const updating = updatingProgrammeId === programme.id;
              const actionDisabled =
                updatingProgrammeId !== null || saving || loading;

              return (
                <article
                  key={programme.id}
                  className="space-y-5 p-6"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold text-white">
                          {programme.title}
                        </h3>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${statusStyle(programme.status)}`}
                        >
                          {programme.status}
                        </span>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            programme.published
                              ? "bg-emerald-500/10 text-emerald-400"
                              : "bg-slate-700 text-slate-300"
                          }`}
                        >
                          {programme.published ? "Published" : "Unpublished"}
                        </span>
                      </div>

                      <p className="mt-2 break-all text-xs text-slate-500">
                        /programmes/{programme.slug}
                      </p>

                      {programme.description && (
                        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">
                          {programme.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
  <Link
    href={`/admin/programmes/${programme.id}/questions`}
    className="rounded-lg border border-purple-500/30 px-3 py-2 text-xs font-medium text-purple-300 transition hover:bg-purple-500/10"
  >
    Manage Questions
  </Link>

  <button
    type="button"
    disabled={actionDisabled}
    onClick={() => startEditProgramme(programme)}
                        className="rounded-lg border border-blue-500/30 px-3 py-2 text-xs font-medium text-[#D5B56A] transition hover:bg-[#E8CC8B]/10 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        disabled={
                          actionDisabled ||
                          (!programme.published && programme.status === "completed")
                        }
                        onClick={() =>
                          updateProgrammePublication(
                            programme,
                            !programme.published
                          )
                        }
                        title={
                          !programme.published && programme.status === "completed"
                            ? "Completed programmes cannot be published."
                            : undefined
                        }
                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          programme.published
                            ? "border-amber-500/30 text-amber-400 hover:bg-amber-500/10"
                            : "border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                        }`}
                      >
                        {updating
                          ? "Updating..."
                          : programme.published
                            ? "Unpublish"
                            : "Publish"}
                      </button>

                      {programme.status !== "active" && (
                        <button
                          type="button"
                          disabled={actionDisabled}
                          onClick={() =>
                            updateProgrammeStatus(programme, "active")
                          }
                          className="rounded-lg border border-emerald-500/30 px-3 py-2 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {updating ? "Updating..." : "Activate"}
                        </button>
                      )}

                      {programme.status !== "closed" && (
                        <button
                          type="button"
                          disabled={actionDisabled}
                          onClick={() =>
                            updateProgrammeStatus(programme, "closed")
                          }
                          className="rounded-lg border border-amber-500/30 px-3 py-2 text-xs font-medium text-amber-400 transition hover:bg-amber-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {updating ? "Updating..." : "Close"}
                        </button>
                      )}

                      {programme.status !== "completed" && (
                        <button
                          type="button"
                          disabled={actionDisabled}
                          onClick={() =>
                            updateProgrammeStatus(programme, "completed")
                          }
                          className="rounded-lg border border-blue-500/30 px-3 py-2 text-xs font-medium text-[#D5B56A] transition hover:bg-[#E8CC8B]/10 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {updating ? "Updating..." : "Complete"}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-4 border-t border-slate-800 pt-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <p className="text-xs text-slate-500">Venue</p>
                      <p className="mt-1 text-slate-300">
                        {programme.venue || "Not specified"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Event Date</p>
                      <p className="mt-1 text-slate-300">
                        {formatDate(programme.event_date)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Registration Deadline
                      </p>
                      <p className="mt-1 text-slate-300">
                        {formatDate(programme.registration_deadline)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Participant Limit
                      </p>
                      <p className="mt-1 text-slate-300">
                        {programme.participant_limit ?? "Unlimited"}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
