
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Programme = {
  id: string;
  title: string;
};

type State = {
  id: string;
  name: string;
};

type Lga = {
  id: string;
  name: string;
};

type Registration = {
  registration_id: string;
  registration_code: string;
  programme_id: string;
  programme_title: string;
  registrant_id: string;
  full_name: string;
  phone: string;
  email: string | null;
  gender: string | null;
  date_of_birth: string | null;
  state_name: string | null;
  lga_name: string | null;
  settlement_name: string | null;
  registration_status: string;
  registered_at: string;
};

type Props = {
  programmes: Programme[];
  isSuperAdmin: boolean;
};

const PAGE_SIZE = 50;

export default function RegistrationManager({
  programmes,
  isSuperAdmin,
}: Props) {
  const supabase = createClient();

  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [states, setStates] = useState<State[]>([]);
  const [lgas, setLgas] = useState<Lga[]>([]);

  const [search, setSearch] = useState("");
  const [programmeId, setProgrammeId] = useState("");
  const [stateId, setStateId] = useState("");
  const [lgaId, setLgaId] = useState("");
  const [status, setStatus] = useState("");

  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  async function loadRegistrations(nextOffset = 0) {
    setLoading(true);
    setError("");

    const { data, error: rpcError } = await supabase.rpc(
      "admin_list_registrations",
      {
        p_search: search.trim() || null,
        p_programme_id: programmeId || null,
        p_state_id: stateId || null,
        p_lga_id: lgaId || null,
        p_status: status || null,
        p_limit: PAGE_SIZE,
        p_offset: nextOffset,
      }
    );

    if (rpcError) {
      setError(rpcError.message);
      setRegistrations([]);
    } else {
      setRegistrations((data ?? []) as Registration[]);
      setOffset(nextOffset);
    }

    setLoading(false);
  }

  async function updateRegistrationStatus(
    registration: Registration,
    newStatus: string
  ) {
    if (newStatus === registration.registration_status) return;

    const confirmed = window.confirm(
      `Change "${registration.registration_code}" status to ${newStatus.toUpperCase()}?`
    );

    if (!confirmed) return;

    setError("");
    setUpdatingId(registration.registration_id);

    const { error: updateError } = await supabase.rpc(
      "admin_update_registration_status",
      {
        p_registration_id: registration.registration_id,
        p_status: newStatus,
      }
    );

    if (updateError) {
      setError(updateError.message);
    } else {
      setRegistrations((current) =>
        current.map((item) =>
          item.registration_id === registration.registration_id
            ? { ...item, registration_status: newStatus }
            : item
        )
      );
    }

    setUpdatingId(null);
  }

  // DELETE ONE PROGRAMME REGISTRATION
  async function deleteRegistration(registration: Registration) {
    if (!isSuperAdmin) {
      setError("Only the Super Admin can delete registrations.");
      return;
    }

    const confirmed = window.confirm(
      `DELETE THIS REGISTRATION?\n\nParticipant: ${registration.full_name}\nRegistration Code: ${registration.registration_code}\nProgramme: ${registration.programme_title}\n\nThis will permanently delete this programme registration and its associated attendance and answers.\n\nIf this is the participant's only registration, their participant profile will also be deleted.\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setDeletingId(registration.registration_id);

    try {
      const { error: deleteError } = await supabase.rpc(
        "admin_delete_registration",
        {
          p_registration_id: registration.registration_id,
        }
      );

      if (deleteError) {
        throw new Error(deleteError.message);
      }

      const nextOffset =
        registrations.length === 1 && offset > 0
          ? Math.max(0, offset - PAGE_SIZE)
          : offset;

      await loadRegistrations(nextOffset);
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete this registration."
      );
    } finally {
      setDeletingId(null);
    }
  }

  // DELETE A PARTICIPANT AND ALL THEIR REGISTRATIONS
  async function deleteParticipant(registration: Registration) {
    if (!isSuperAdmin) {
      setError("Only the Super Admin can delete participants.");
      return;
    }

    const confirmed = window.confirm(
      `PERMANENTLY DELETE THIS PARTICIPANT?\n\nParticipant: ${registration.full_name}\nPhone: ${registration.phone}\n\nThis will permanently delete the participant's profile, ALL programme registrations, attendance records and registration answers.\n\nThis action cannot be undone.\n\nAre you absolutely sure?`
    );

    if (!confirmed) return;

    setError("");
    setDeletingId(registration.registrant_id);

    try {
      const { error: deleteError } = await supabase.rpc(
        "admin_delete_participant",
        {
          p_registrant_id: registration.registrant_id,
        }
      );

      if (deleteError) {
        throw new Error(deleteError.message);
      }

      const nextOffset =
        registrations.length === 1 && offset > 0
          ? Math.max(0, offset - PAGE_SIZE)
          : offset;

      await loadRegistrations(nextOffset);
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete this participant."
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function exportRegistrations() {
    setError("");
    setExporting(true);

    try {
      const allRecords: Registration[] = [];
      let currentOffset = 0;

      while (true) {
        const { data, error: exportError } = await supabase.rpc(
          "admin_list_registrations",
          {
            p_search: search.trim() || null,
            p_programme_id: programmeId || null,
            p_state_id: stateId || null,
            p_lga_id: lgaId || null,
            p_status: status || null,
            p_limit: 100,
            p_offset: currentOffset,
          }
        );

        if (exportError) {
          throw new Error(exportError.message);
        }

        const batch = (data ?? []) as Registration[];
        allRecords.push(...batch);

        if (batch.length < 100) break;

        currentOffset += 100;
      }

      if (allRecords.length === 0) {
        setError("There are no registration records to export.");
        return;
      }

      const headers = [
        "Registration Code",
        "Full Name",
        "Phone",
        "Email",
        "Gender",
        "Date of Birth",
        "Programme",
        "State",
        "LGA",
        "Settlement",
        "Status",
        "Registration Date",
      ];

      const rows = allRecords.map((item) => [
        item.registration_code,
        item.full_name,
        item.phone,
        item.email ?? "",
        item.gender ?? "",
        item.date_of_birth ?? "",
        item.programme_title,
        item.state_name ?? "",
        item.lga_name ?? "",
        item.settlement_name ?? "",
        item.registration_status,
        item.registered_at,
      ]);

      const escapeCsv = (value: string) => {
        const safeValue = String(value).replace(/"/g, '""');
        return `"${safeValue}"`;
      };

      const csvContent = [
        headers.map(escapeCsv).join(","),
        ...rows.map((row) => row.map(escapeCsv).join(",")),
      ].join("\r\n");

      const blob = new Blob(["\uFEFF" + csvContent], {
        type: "text/csv;charset=utf-8;",
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `COVENANT CHAPEL INTERNATIONAL (CCI)-Registrations-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(url);
    } catch (exportError) {
      setError(
        exportError instanceof Error
          ? exportError.message
          : "Unable to export registrations."
      );
    } finally {
      setExporting(false);
    }
  }

  useEffect(() => {
    async function loadStates() {
      const { data, error: stateError } = await supabase
        .from("states")
        .select("id, name")
        .eq("is_verified", true)
        .order("name");

      if (stateError) {
        setError(stateError.message);
        return;
      }

      setStates(data ?? []);
    }

    loadStates();
    loadRegistrations(0);
  }, []);

  async function handleStateChange(value: string) {
    setStateId(value);
    setLgaId("");
    setLgas([]);

    if (!value) return;

    const { data, error: lgaError } = await supabase
      .from("lgas")
      .select("id, name")
      .eq("state_id", value)
      .eq("is_verified", true)
      .order("name");

    if (lgaError) {
      setError(lgaError.message);
      return;
    }

    setLgas(data ?? []);
  }

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    loadRegistrations(0);
  }

  async function clearFilters() {
    setSearch("");
    setProgrammeId("");
    setStateId("");
    setLgaId("");
    setStatus("");
    setLgas([]);
    setOffset(0);
    setLoading(true);
    setError("");

    const { data, error: rpcError } = await supabase.rpc(
      "admin_list_registrations",
      {
        p_search: null,
        p_programme_id: null,
        p_state_id: null,
        p_lga_id: null,
        p_status: null,
        p_limit: PAGE_SIZE,
        p_offset: 0,
      }
    );

    if (rpcError) {
      setError(rpcError.message);
      setRegistrations([]);
    } else {
      setRegistrations((data ?? []) as Registration[]);
    }

    setLoading(false);
  }

  const firstRecord = registrations.length > 0 ? offset + 1 : 0;
  const lastRecord = offset + registrations.length;
  const canGoBack = offset > 0;
  const canGoForward = registrations.length === PAGE_SIZE;

  return (
    <div className="space-y-7">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#1C1420] p-6">
          <p className="text-sm text-slate-400">Records on this page</p>
          <p className="mt-2 text-3xl font-black">
            {registrations.length}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#1C1420] p-6">
          <p className="text-sm text-slate-400">Page size</p>
          <p className="mt-2 text-3xl font-black">{PAGE_SIZE}</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#1C1420] p-6">
          <p className="text-sm text-slate-400">Current position</p>
          <p className="mt-2 text-3xl font-black">
            {firstRecord}–{lastRecord}
          </p>
        </div>
      </div>

      <div className="rounded-3xl border border-white/10 bg-[#1C1420] p-6 sm:p-8">
        <h2 className="text-xl font-bold">Find Participants</h2>

        <p className="mt-2 text-sm text-slate-400">
          Search using a participant's name, phone number or registration code.
        </p>

        <form onSubmit={handleSearch} className="mt-6 space-y-5">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, phone or registration code..."
            className="w-full rounded-xl border border-white/10 bg-[#100B12] px-4 py-3 text-white outline-none focus:border-blue-500"
          />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={programmeId}
              onChange={(event) => setProgrammeId(event.target.value)}
              className="rounded-xl border border-white/10 bg-[#100B12] px-4 py-3 text-white"
            >
              <option value="">All Programmes</option>
              {programmes.map((programme) => (
                <option key={programme.id} value={programme.id}>
                  {programme.title}
                </option>
              ))}
            </select>

            <select
              value={stateId}
              onChange={(event) => handleStateChange(event.target.value)}
              className="rounded-xl border border-white/10 bg-[#100B12] px-4 py-3 text-white"
            >
              <option value="">All States</option>
              {states.map((state) => (
                <option key={state.id} value={state.id}>
                  {state.name}
                </option>
              ))}
            </select>

            <select
              value={lgaId}
              onChange={(event) => setLgaId(event.target.value)}
              disabled={!stateId}
              className="rounded-xl border border-white/10 bg-[#100B12] px-4 py-3 text-white disabled:opacity-40"
            >
              <option value="">All LGAs</option>
              {lgas.map((lga) => (
                <option key={lga.id} value={lga.id}>
                  {lga.name}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="rounded-xl border border-white/10 bg-[#100B12] px-4 py-3 text-white"
            >
              <option value="">All Statuses</option>
              <option value="confirmed">Confirmed</option>
              <option value="pending">Pending</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={loading || exporting || deletingId !== null}
              className="rounded-xl bg-[#D5B56A] px-6 py-3 font-bold text-white transition hover:bg-[#E8CC8B] disabled:opacity-50"
            >
              {loading ? "Searching..." : "Search Registrations"}
            </button>

            <button
              type="button"
              onClick={clearFilters}
              disabled={loading || exporting || deletingId !== null}
              className="rounded-xl border border-white/15 px-6 py-3 font-semibold text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
            >
              Clear Filters
            </button>
          </div>
        </form>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#1C1420]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-6">
          <div>
            <h2 className="text-xl font-bold">Registered Participants</h2>
            <p className="mt-1 text-sm text-slate-400">
              Participant registration records
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => loadRegistrations(offset)}
              disabled={loading || exporting || deletingId !== null}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/5 disabled:opacity-50"
            >
              Refresh
            </button>

            <button
              type="button"
              onClick={exportRegistrations}
              disabled={loading || exporting || deletingId !== null}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              {exporting ? "Exporting..." : "Export CSV"}
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400">
            Loading registration records...
          </div>
        ) : registrations.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-lg font-bold">No registrations found</p>
            <p className="mt-2 text-sm text-slate-400">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1300px] text-left text-sm">
              <thead className="bg-[#100B12] text-slate-400">
                <tr>
                  <th className="px-5 py-4 font-semibold">Registration Code</th>
                  <th className="px-5 py-4 font-semibold">Participant</th>
                  <th className="px-5 py-4 font-semibold">Contact</th>
                  <th className="px-5 py-4 font-semibold">Programme</th>
                  <th className="px-5 py-4 font-semibold">Location</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 font-semibold">Registered</th>
                  <th className="px-5 py-4 font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">
                {registrations.map((registration) => {
                  const registrationDeleting =
                    deletingId === registration.registration_id;

                  const participantDeleting =
                    deletingId === registration.registrant_id;

                  const rowDeleting =
                    registrationDeleting || participantDeleting;

                  return (
                    <tr
                      key={registration.registration_id}
                      className="transition hover:bg-white/[0.03]"
                    >
                      <td className="px-5 py-4 font-bold text-[#D5B56A]">
                        {registration.registration_code}
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-semibold">
                          {registration.full_name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {registration.gender || "Gender not provided"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p>{registration.phone}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {registration.email || "No email"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        {registration.programme_title}
                      </td>

                      <td className="px-5 py-4 text-slate-300">
                        <p>{registration.state_name || "—"}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {registration.lga_name || "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <select
                          value={registration.registration_status}
                          disabled={
                            updatingId === registration.registration_id ||
                            deletingId !== null
                          }
                          onChange={(event) =>
                            updateRegistrationStatus(
                              registration,
                              event.target.value
                            )
                          }
                          className="rounded-lg border border-white/10 bg-[#100B12] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          <option value="confirmed">Confirmed</option>
                          <option value="pending">Pending</option>
                          <option value="cancelled">Cancelled</option>
                        </select>

                        {updatingId === registration.registration_id && (
                          <p className="mt-1 text-xs text-[#D5B56A]">
                            Updating...
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4 text-slate-400">
                        {new Date(
                          registration.registered_at
                        ).toLocaleDateString("en-NG", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-col items-start gap-2">
                          <Link
                            href={`/admin/registrations/${registration.registration_id}`}
                            className="inline-flex whitespace-nowrap rounded-lg border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-xs font-bold text-blue-300 transition hover:border-blue-400 hover:bg-blue-500/20 hover:text-white"
                          >
                            View Details →
                          </Link>

                          {isSuperAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  deleteRegistration(registration)
                                }
                                disabled={
                                  deletingId !== null ||
                                  updatingId !== null ||
                                  exporting
                                }
                                className="w-full whitespace-nowrap rounded-lg border border-orange-500/30 bg-orange-500/10 px-4 py-2 text-xs font-bold text-orange-300 transition hover:border-orange-400 hover:bg-orange-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                {registrationDeleting
                                  ? "Deleting registration..."
                                  : "Delete Registration"}
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  deleteParticipant(registration)
                                }
                                disabled={
                                  deletingId !== null ||
                                  updatingId !== null ||
                                  exporting
                                }
                                className="w-full whitespace-nowrap rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-bold text-red-300 transition hover:border-red-400 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                {participantDeleting
                                  ? "Deleting participant..."
                                  : "Delete Participant"}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 p-5">
          <p className="text-sm text-slate-400">
            Showing {firstRecord}–{lastRecord}
          </p>

          <div className="flex gap-3">
            <button
              type="button"
              disabled={!canGoBack || loading || deletingId !== null}
              onClick={() =>
                loadRegistrations(Math.max(0, offset - PAGE_SIZE))
              }
              className="rounded-lg border border-white/10 px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-30"
            >
              Previous
            </button>

            <button
              type="button"
              disabled={!canGoForward || loading || deletingId !== null}
              onClick={() => loadRegistrations(offset + PAGE_SIZE)}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-30"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
