
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Html5Qrcode } from "html5-qrcode";
import { createClient } from "@/lib/supabase/client";

type AttendanceRecord = {
  attendance_id: string;
  registration_id: string;
  registration_code: string;
  participant_name: string;
  phone: string;
  programme_title: string;
  check_in_method: string;
  checked_in_at: string;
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

type CheckInResult = {
  attendance_id: string;
  registration_id: string;
  registration_code: string;
  participant_name: string;
  programme_title: string;
  check_in_method: string;
  checked_in_at: string;
};

const PAGE_SIZE = 50;

export default function AttendanceManager() {
  const supabase = useRef(createClient()).current;
  const scanner = useRef<Html5Qrcode | null>(null);
  const processing = useRef(false);

  const [registrationCode, setRegistrationCode] = useState("");

  const [search, setSearch] = useState("");
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [participants, setParticipants] = useState<Registration[]>([]);
  const [participantSearch, setParticipantSearch] = useState("");
  const [participantStatus, setParticipantStatus] = useState("all");
  const [participantPage, setParticipantPage] = useState(0);
  const [participantsLoading, setParticipantsLoading] = useState(true);

  const [checkingIn, setCheckingIn] = useState(false);
  const [cameraRunning, setCameraRunning] = useState(false);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">(
    "success"
  );

  const [lastCheckIn, setLastCheckIn] = useState<CheckInResult | null>(null);

  // LOAD REGISTERED PARTICIPANTS
  const loadParticipants = useCallback(
    async (
      searchTerm = "",
      status = "all",
      page = 0
    ) => {
      setParticipantsLoading(true);

      const { data, error } = await supabase.rpc(
        "admin_list_registrations",
        {
          p_search: searchTerm.trim() || null,
          p_programme_id: null,
          p_state_id: null,
          p_lga_id: null,
          p_status: status === "all" ? null : status,
          p_limit: PAGE_SIZE,
          p_offset: page * PAGE_SIZE,
        }
      );

      if (error) {
        setMessage(error.message);
        setMessageType("error");
      } else {
        setParticipants((data || []) as Registration[]);
      }

      setParticipantsLoading(false);
    },
    [supabase]
  );

  // LOAD ATTENDANCE HISTORY
  const loadAttendance = useCallback(
    async (searchTerm = "") => {
      setLoading(true);

      const { data, error } = await supabase.rpc(
        "admin_list_attendance",
        {
          p_search: searchTerm.trim() || null,
          p_limit: 500,
        }
      );

      if (error) {
        setMessage(error.message);
        setMessageType("error");
      } else {
        setRecords((data || []) as AttendanceRecord[]);
      }

      setLoading(false);
    },
    [supabase]
  );

  useEffect(() => {
    void loadParticipants();
    void loadAttendance();

    return () => {
      const activeScanner = scanner.current;

      if (activeScanner?.isScanning) {
        void activeScanner.stop().catch(() => {});
      }
    };
  }, [loadParticipants, loadAttendance]);

  // CHECK-IN FUNCTION
  async function performCheckIn(
    code: string,
    method: "manual" | "qr"
  ) {
    const cleanCode = code.trim();

    if (!cleanCode) {
      setMessage("Enter a registration code.");
      setMessageType("error");
      return;
    }

    if (processing.current) return;

    processing.current = true;
    setCheckingIn(true);
    setMessage("");
    setLastCheckIn(null);

    try {
      const { data, error } = await supabase.rpc(
        "admin_check_in_registration",
        {
          p_registration_code: cleanCode,
          p_check_in_method: method,
          p_notes: null,
        }
      );

      if (error) throw error;

      const result = Array.isArray(data) ? data[0] : data;

      if (!result) {
        throw new Error("The check-in was not completed.");
      }

      setLastCheckIn(result as CheckInResult);

      setMessage(
        `${result.participant_name} has been checked in successfully.`
      );

      setMessageType("success");
      setRegistrationCode("");

      await Promise.all([
        loadAttendance(search),
        loadParticipants(
          participantSearch,
          participantStatus,
          participantPage
        ),
      ]);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to complete check-in."
      );

      setMessageType("error");
    } finally {
      processing.current = false;
      setCheckingIn(false);
    }
  }

  // START QR SCANNER
  async function startCamera() {
    setMessage("");

    try {
      if (!scanner.current) {
        scanner.current = new Html5Qrcode(
          "gocch-attendance-scanner"
        );
      }

      await scanner.current.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
        },
        async (decodedText) => {
          if (processing.current) return;

          const code = decodedText.trim();

          await stopCamera();
          await performCheckIn(code, "qr");
        },
        () => {}
      );

      setCameraRunning(true);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to start the camera. Check camera permissions."
      );

      setMessageType("error");
    }
  }

  // STOP QR SCANNER
  async function stopCamera() {
    if (scanner.current?.isScanning) {
      try {
        await scanner.current.stop();
      } catch {
        // Scanner may already have stopped.
      }
    }

    setCameraRunning(false);
  }

  // SEARCH PARTICIPANTS
  async function handleParticipantSearch(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setParticipantPage(0);

    await loadParticipants(
      participantSearch,
      participantStatus,
      0
    );
  }

  // FILTER PARTICIPANTS BY REGISTRATION STATUS
  async function handleStatusFilter(value: string) {
    setParticipantStatus(value);
    setParticipantPage(0);

    await loadParticipants(
      participantSearch,
      value,
      0
    );
  }

  // CHANGE PARTICIPANT PAGE
  async function changeParticipantPage(nextPage: number) {
    if (nextPage < 0) return;

    setParticipantPage(nextPage);

    await loadParticipants(
      participantSearch,
      participantStatus,
      nextPage
    );
  }

  // SEARCH ATTENDANCE HISTORY
  async function handleHistorySearch(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    await loadAttendance(search);
  }

  // CHECK WHETHER A PARTICIPANT HAS ALREADY CHECKED IN
  function hasCheckedIn(registrationId: string) {
    return records.some(
      (record) => record.registration_id === registrationId
    );
  }

  return (
    <div className="space-y-8">

      {/* REGISTERED PARTICIPANTS */}
      <section className="rounded-2xl border border-slate-800 bg-[#1C1420] p-6">
        <div className="mb-6">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#D5B56A]">
            Registration Directory
          </p>

          <h2 className="mt-2 text-xl font-bold">
            Registered Participants
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            View participants across all registration statuses.
            Only confirmed registrations are eligible for check-in.
          </p>
        </div>

        {/* PARTICIPANT SEARCH AND FILTER */}
        <form
          onSubmit={handleParticipantSearch}
          className="mb-6 grid gap-3 md:grid-cols-[1fr_220px_auto]"
        >
          <input
            type="search"
            value={participantSearch}
            onChange={(event) =>
              setParticipantSearch(event.target.value)
            }
            placeholder="Search name, phone or registration code..."
            className="min-w-0 rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
          />

          <select
            value={participantStatus}
            onChange={(event) =>
              void handleStatusFilter(event.target.value)
            }
            className="rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
          >
            <option value="all">All Registration Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <button
            type="submit"
            disabled={participantsLoading}
            className="rounded-xl bg-[#D5B56A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#E8CC8B] disabled:opacity-50"
          >
            Search
          </button>
        </form>

        {/* PARTICIPANT LIST */}
        {participantsLoading ? (
          <p className="py-10 text-center text-sm text-slate-400">
            Loading registered participants...
          </p>
        ) : participants.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">
            No registered participants found.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-700 text-slate-400">
                    <th className="px-4 py-3">Participant</th>
                    <th className="px-4 py-3">Registration Code</th>
                    <th className="px-4 py-3">Programme</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Attendance</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {participants.map((participant) => {
                    const checkedIn = hasCheckedIn(
                      participant.registration_id
                    );

                    const confirmed =
                      participant.registration_status === "confirmed";

                    return (
                      <tr
                        key={participant.registration_id}
                        className="border-b border-slate-800 text-slate-200"
                      >
                        <td className="px-4 py-4">
                          <p className="font-semibold">
                            {participant.full_name}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {participant.phone}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {participant.email || "No email provided"}
                          </p>

                          {participant.gender && (
                            <p className="mt-1 text-xs text-slate-500">
                              {participant.gender}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-4 font-mono text-xs">
                          {participant.registration_code}
                        </td>

                        <td className="px-4 py-4">
                          {participant.programme_title}
                        </td>

                        <td className="px-4 py-4 text-xs text-slate-400">
                          <p>{participant.state_name || "—"}</p>
                          <p className="mt-1">
                            {participant.lga_name || "—"}
                          </p>
                          <p className="mt-1">
                            {participant.settlement_name || ""}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <span
                            className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                              confirmed
                                ? "bg-emerald-500/10 text-emerald-400"
                                : participant.registration_status === "pending"
                                ? "bg-amber-500/10 text-amber-400"
                                : "bg-red-500/10 text-red-400"
                            }`}
                          >
                            {participant.registration_status.toUpperCase()}
                          </span>
                        </td>

                        <td className="px-4 py-4">
                          {checkedIn ? (
                            <span className="text-xs font-semibold text-emerald-400">
                              Checked In
                            </span>
                          ) : (
                            <span className="text-xs text-slate-500">
                              Not checked in
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex flex-col items-start gap-2">
                            <Link
                              href={`/admin/registrations/${participant.registration_id}`}
                              className="text-xs font-semibold text-[#D5B56A] hover:text-blue-300"
                            >
                              View Details
                            </Link>

                            <button
                              type="button"
                              disabled={
                                !confirmed || checkedIn || checkingIn
                              }
                              onClick={() =>
                                void performCheckIn(
                                  participant.registration_code,
                                  "manual"
                                )
                              }
                              className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
                            >
                              {checkedIn
                                ? "Already Checked In"
                                : !confirmed
                                ? "Not Eligible"
                                : "Check In"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-5">
              <p className="text-sm text-slate-400">
                Page {participantPage + 1}
                {" · "}
                Showing {participants.length} participant
                {participants.length === 1 ? "" : "s"}
              </p>

              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={
                    participantPage === 0 || participantsLoading
                  }
                  onClick={() =>
                    void changeParticipantPage(participantPage - 1)
                  }
                  className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={
                    participants.length < PAGE_SIZE ||
                    participantsLoading
                  }
                  onClick={() =>
                    void changeParticipantPage(participantPage + 1)
                  }
                  className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}

        <div className="mt-6 rounded-xl border border-[#D5B56A]/20 bg-[#D5B56A]/5 p-4">
          <p className="text-sm font-semibold text-blue-300">
            Registration and attendance rules
          </p>

          <ul className="mt-2 space-y-1 text-sm text-slate-400">
            <li>• All registration statuses are visible.</li>
            <li>• Confirmed participants can be checked in.</li>
            <li>• Pending participants must be confirmed first.</li>
            <li>• Cancelled participants cannot check in.</li>
            <li>• Duplicate check-ins are rejected by the system.</li>
          </ul>
        </div>
      </section>

      {/* PARTICIPANT CHECK-IN */}
      <section className="rounded-2xl border border-slate-800 bg-[#1C1420] p-6">
        <div className="mb-5">
          <h2 className="text-xl font-bold">
            Participant Check-in
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Scan a participant QR code or enter their registration code.
            Only confirmed registrations can be checked in.
          </p>
        </div>

        {message && (
          <div
            role="status"
            className={`mb-5 rounded-xl border p-4 text-sm ${
              messageType === "success"
                ? "border-emerald-700 bg-emerald-950/40 text-emerald-300"
                : "border-red-700 bg-red-950/40 text-red-300"
            }`}
          >
            {message}
          </div>
        )}

        {lastCheckIn && (
          <div className="mb-5 rounded-xl border border-emerald-800 bg-emerald-950/30 p-4">
            <p className="font-semibold text-emerald-300">
              Check-in successful
            </p>

            <p className="mt-2 text-sm text-white">
              Participant: {lastCheckIn.participant_name}
            </p>

            <p className="text-sm text-slate-300">
              Programme: {lastCheckIn.programme_title}
            </p>

            <p className="text-sm text-slate-300">
              Registration code: {lastCheckIn.registration_code}
            </p>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {/* QR SCANNER */}
          <div>
            <h3 className="mb-3 font-semibold">
              QR Code Scanner
            </h3>

            <div
              id="gocch-attendance-scanner"
              className="min-h-64 overflow-hidden rounded-xl border border-slate-700 bg-black"
            />

            <div className="mt-4 flex flex-wrap gap-3">
              {!cameraRunning ? (
                <button
                  type="button"
                  onClick={startCamera}
                  disabled={checkingIn}
                  className="rounded-xl bg-[#D5B56A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#E8CC8B] disabled:opacity-50"
                >
                  Start QR Scanner
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-500"
                >
                  Stop Camera
                </button>
              )}
            </div>

            <p className="mt-3 text-xs leading-5 text-slate-500">
              Camera access requires permission and a secure connection
              (HTTPS or localhost).
            </p>
          </div>

          {/* MANUAL CHECK-IN */}
          <div>
            <h3 className="mb-3 font-semibold">
              Manual Check-in
            </h3>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void performCheckIn(registrationCode, "manual");
              }}
              className="space-y-4"
            >
              <label
                htmlFor="registration-code"
                className="block text-sm text-slate-300"
              >
                Participant Registration Code
              </label>

              <input
                id="registration-code"
                type="text"
                value={registrationCode}
                onChange={(event) =>
                  setRegistrationCode(event.target.value)
                }
                placeholder="Enter registration code"
                className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-white outline-none focus:border-blue-500"
              />

              <button
                type="submit"
                disabled={checkingIn}
                className="w-full rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
              >
                {checkingIn ? "Processing..." : "Confirm Check-in"}
              </button>
            </form>

            <div className="mt-6 rounded-xl border border-slate-800 bg-[#100B12] p-4">
              <p className="text-sm font-semibold text-white">
                Check-in rules
              </p>

              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li>• Confirmed registrations only.</li>
                <li>• Pending registrations cannot check in.</li>
                <li>• Cancelled registrations cannot check in.</li>
                <li>• Duplicate check-ins are rejected.</li>
                <li>• Check-ins are recorded with date and time.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ATTENDANCE HISTORY */}
      <section
        id="history"
        className="scroll-mt-8 rounded-2xl border border-slate-800 bg-[#1C1420] p-6"
      >
        <div className="mb-5">
          <h2 className="text-xl font-bold">
            Attendance History
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            View and search recorded participant check-ins.
          </p>
        </div>

        <form
          onSubmit={handleHistorySearch}
          className="mb-5 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, phone, code or programme..."
            className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
          />

          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-[#D5B56A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#E8CC8B] disabled:opacity-50"
          >
            Search
          </button>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              void loadAttendance("");
            }}
            className="rounded-xl border border-slate-700 px-6 py-3 text-sm text-slate-300 hover:bg-slate-800"
          >
            Clear
          </button>
        </form>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-400">
            Loading attendance records...
          </p>
        ) : records.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            No attendance records found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400">
                  <th className="px-4 py-3">Participant</th>
                  <th className="px-4 py-3">Registration Code</th>
                  <th className="px-4 py-3">Programme</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Check-in Time</th>
                </tr>
              </thead>

              <tbody>
                {records.map((record) => (
                  <tr
                    key={record.attendance_id}
                    className="border-b border-slate-800 text-slate-200"
                  >
                    <td className="px-4 py-4">
                      <p className="font-medium">
                        {record.participant_name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {record.phone}
                      </p>
                    </td>

                    <td className="px-4 py-4 font-mono text-xs">
                      {record.registration_code}
                    </td>

                    <td className="px-4 py-4">
                      {record.programme_title}
                    </td>

                    <td className="px-4 py-4">
                      <span className="rounded-full bg-slate-800 px-3 py-1 text-xs">
                        {record.check_in_method.toUpperCase()}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-slate-400">
                      {new Date(
                        record.checked_in_at
                      ).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
