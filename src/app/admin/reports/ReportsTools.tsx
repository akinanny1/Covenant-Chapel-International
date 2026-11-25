
"use client";

import { useMemo, useState } from "react";

type RegistrationItem = {
  programme?: string;
  state?: string;
  month?: string;
  count: number;
};

type AttendanceItem = {
  programme?: string;
  state?: string;
  lga?: string;
  confirmed: number;
  checked_in: number;
  absent: number;
  attendance_percentage?: number;
};

type Props = {
  registrationsByProgramme: RegistrationItem[];
  registrationsByState: RegistrationItem[];
  monthlyRegistrations: RegistrationItem[];
  attendanceByProgramme: AttendanceItem[];
  attendanceByState: AttendanceItem[];
  attendanceByLga: AttendanceItem[];
};

function escapeCsv(value: string | number) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function ReportTable({
  title,
  items,
  label,
  attendance = false,
}: {
  title: string;
  items: (RegistrationItem | AttendanceItem)[];
  label: "programme" | "state" | "lga" | "month";
  attendance?: boolean;
}) {
  const getName = (item: RegistrationItem | AttendanceItem) => {
  if (label === "programme") {
    return item.programme ?? "Not specified";
  }

  if (label === "state") {
    return item.state ?? "Not specified";
  }

  if (label === "lga") {
    return (item as AttendanceItem).lga ?? "Not specified";
  }

  return (item as RegistrationItem).month ?? "Not specified";
};

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#1C1420]">
      <div className="border-b border-slate-800 p-5">
        <h3 className="font-semibold">{title}</h3>
      </div>

      {items.length === 0 ? (
        <p className="p-5 text-sm text-slate-400">
          No matching records found.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#100B12] text-xs uppercase text-slate-400">
              <tr>
                <th className="px-5 py-4">Name</th>
                {attendance ? (
                  <>
                    <th className="px-5 py-4">Confirmed</th>
                    <th className="px-5 py-4">Checked In</th>
                    <th className="px-5 py-4">Absent</th>
                    {label === "programme" && (
                      <th className="px-5 py-4">Attendance</th>
                    )}
                  </>
                ) : (
                  <th className="px-5 py-4">Registrations</th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800">
              {items.map((item, index) => (
                <tr key={`${getName(item)}-${index}`}>
                  <td className="px-5 py-4 font-medium text-slate-200">
                    {getName(item)}
                  </td>

                  {attendance ? (
                    <>
                      <td className="px-5 py-4 text-slate-300">
                        {(item as AttendanceItem).confirmed}
                      </td>
                      <td className="px-5 py-4 text-green-400">
                        {(item as AttendanceItem).checked_in}
                      </td>
                      <td className="px-5 py-4 text-amber-400">
                        {(item as AttendanceItem).absent}
                      </td>
                      {label === "programme" && (
                        <td className="px-5 py-4 text-[#D5B56A]">
                          {Number(
                            (item as AttendanceItem).attendance_percentage ?? 0
                          ).toFixed(2)}%
                        </td>
                      )}
                    </>
                  ) : (
                    <td className="px-5 py-4 text-[#D5B56A]">
                      {(item as RegistrationItem).count}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function ReportsTools({
  registrationsByProgramme,
  registrationsByState,
  monthlyRegistrations,
  attendanceByProgramme,
  attendanceByState,
  attendanceByLga,
}: Props) {
  const [search, setSearch] = useState("");

  const filterItems = <T extends object>(
    items: T[],
    field: keyof T
  ): T[] => {
    const term = search.trim().toLowerCase();

    if (!term) return items;

    return items.filter((item) =>
      String(item[field] ?? "").toLowerCase().includes(term)
    );
  };

  const filteredRegistrationProgrammes = useMemo(
    () => filterItems(registrationsByProgramme, "programme"),
    [registrationsByProgramme, search]
  );

  const filteredRegistrationStates = useMemo(
    () => filterItems(registrationsByState, "state"),
    [registrationsByState, search]
  );

  const filteredMonths = useMemo(
    () => filterItems(monthlyRegistrations, "month"),
    [monthlyRegistrations, search]
  );

  const filteredAttendanceProgrammes = useMemo(
    () => filterItems(attendanceByProgramme, "programme"),
    [attendanceByProgramme, search]
  );

  const filteredAttendanceStates = useMemo(
    () => filterItems(attendanceByState, "state"),
    [attendanceByState, search]
  );

  const filteredAttendanceLgas = useMemo(
    () => filterItems(attendanceByLga, "lga"),
    [attendanceByLga, search]
  );

  function exportCsv() {
    const rows: (string | number)[][] = [
      [
        "Report",
        "Name",
        "Registrations",
        "Confirmed",
        "Checked In",
        "Absent",
        "Attendance Percentage",
      ],
    ];

    const addRegistrationRows = (
      report: string,
      items: RegistrationItem[],
      field: "programme" | "state" | "month"
    ) => {
      items.forEach((item) => {
        rows.push([
          report,
          item[field] ?? "Not specified",
          item.count,
          "",
          "",
          "",
          "",
        ]);
      });
    };

    const addAttendanceRows = (
      report: string,
      items: AttendanceItem[],
      field: "programme" | "state" | "lga"
    ) => {
      items.forEach((item) => {
        rows.push([
          report,
          item[field] ?? "Not specified",
          "",
          item.confirmed,
          item.checked_in,
          item.absent,
          item.attendance_percentage ?? "",
        ]);
      });
    };

    addRegistrationRows(
      "Registrations by Programme",
      filteredRegistrationProgrammes,
      "programme"
    );

    addRegistrationRows(
      "Registrations by State",
      filteredRegistrationStates,
      "state"
    );

    addRegistrationRows(
      "Monthly Registrations",
      filteredMonths,
      "month"
    );

    addAttendanceRows(
      "Attendance by Programme",
      filteredAttendanceProgrammes,
      "programme"
    );

    addAttendanceRows(
      "Attendance by State",
      filteredAttendanceStates,
      "state"
    );

    addAttendanceRows(
      "Attendance by LGA",
      filteredAttendanceLgas,
      "lga"
    );

    const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `covenant chapel international (cci)-reports-${new Date().toISOString().slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  return (
    <section className="mt-10">
      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-800 bg-[#1C1420] p-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex-1">
          <h2 className="text-xl font-bold">Report Search & Export</h2>
          <p className="mt-2 text-sm text-slate-400">
            Search programme, state, LGA or month names and export the
            matching report data.
          </p>

          <label
            htmlFor="report-search"
            className="mt-5 block text-sm font-medium text-slate-300"
          >
            Search reports
          </label>

          <input
            id="report-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Enter a programme, state, LGA or month..."
            className="mt-2 w-full rounded-lg border border-slate-700 bg-[#100B12] px-4 py-3 text-sm text-white outline-none focus:border-blue-500 sm:max-w-xl"
          />
        </div>

        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D5B56A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#E8CC8B]"
        >
          Download CSV
        </button>
      </div>

      <div className="space-y-8">
        <ReportTable
          title="Registrations by Programme"
          items={filteredRegistrationProgrammes}
          label="programme"
        />

        <ReportTable
          title="Registrations by State"
          items={filteredRegistrationStates}
          label="state"
        />

        <ReportTable
          title="Monthly Registrations"
          items={filteredMonths}
          label="month"
        />

        <ReportTable
          title="Attendance by Programme"
          items={filteredAttendanceProgrammes}
          label="programme"
          attendance
        />

        <ReportTable
          title="Attendance by State"
          items={filteredAttendanceStates}
          label="state"
          attendance
        />

        <ReportTable
          title="Attendance by LGA"
          items={filteredAttendanceLgas}
          label="lga"
          attendance
        />
      </div>
    </section>
  );
}
