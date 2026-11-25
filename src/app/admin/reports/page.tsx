
import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import ReportsTools from "./ReportsTools";
import { connection } from "next/server";
import ScrollReveal from "@/components/ScrollReveal";

export const instant = false;

type ReportItem = {
  programme?: string;
  state?: string;
  month?: string;
  count: number;
};

type Analytics = {
  total_registrations: number;
  confirmed_registrations: number;
  pending_registrations: number;
  cancelled_registrations: number;
  total_programmes: number;
  active_programmes: number;
  registrations_by_programme: ReportItem[];
  registrations_by_state: ReportItem[];
  monthly_registrations: ReportItem[];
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

type AttendanceAnalytics = {
  total_confirmed: number;
  total_checked_in: number;
  total_absent: number;
  attendance_percentage: number;
  attendance_by_programme: AttendanceItem[];
  attendance_by_state: AttendanceItem[];
  attendance_by_lga: AttendanceItem[];
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-NG").format(value ?? 0);
}

function formatPercent(value: number) {
  return `${Number(value ?? 0).toFixed(2)}%`;
}

function Breakdown({
  title,
  items,
  label,
}: {
  title: string;
  items: ReportItem[];
  label: "programme" | "state";
}) {
  const maximum = Math.max(...items.map((item) => item.count), 1);

  return (
    <section className="cci-card rounded-2xl border border-[#D5B56A]/20 bg-[#1C1420] p-6 transition-all duration-300">
      <h3 className="text-lg font-semibold">{title}</h3>

      {items.length === 0 ? (
        <p className="mt-6 text-sm text-slate-400">
          No registration data available yet.
        </p>
      ) : (
        <div className="mt-6 space-y-5">
          {items.slice(0, 10).map((item, index) => (
            <div key={`${item[label] ?? "item"}-${index}`}>
              <div className="mb-2 flex items-center justify-between gap-4 text-sm">
                <span className="truncate text-slate-300">
                  {item[label] ?? "Not specified"}
                </span>
                <span className="font-semibold text-white">
                  {formatNumber(item.count)}
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-[#D5B56A] transition-all duration-1000"
                  style={{
                    width: `${(item.count / maximum) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function AttendanceBreakdown({
  title,
  items,
  label,
}: {
  title: string;
  items: AttendanceItem[];
  label: "programme" | "state" | "lga";
}) {
  return (
    <section className="cci-card overflow-hidden rounded-2xl border border-[#D5B56A]/20 bg-[#1C1420] transition-all duration-300">
      <div className="border-b border-[#D5B56A]/20 p-6">
        <h3 className="text-lg font-semibold">{title}</h3>
      </div>

      {items.length === 0 ? (
        <p className="p-6 text-sm text-slate-400">
          No attendance data available yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#100B12] text-xs uppercase text-slate-400">
              <tr>
                <th className="px-5 py-4">Name</th>
                <th className="px-5 py-4">Confirmed</th>
                <th className="px-5 py-4">Checked In</th>
                <th className="px-5 py-4">Absent</th>
                {label === "programme" && (
                  <th className="px-5 py-4">Attendance</th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800">
              {items.map((item, index) => (
                <tr
                  key={`${item[label] ?? "item"}-${index}`}
                  className="transition-colors duration-200 hover:bg-white/[0.03]"
                >
                  <td className="px-5 py-4 font-medium text-slate-200">
                    {item[label] ?? "Not specified"}
                  </td>
                  <td className="px-5 py-4 text-slate-300">
                    {formatNumber(item.confirmed)}
                  </td>
                  <td className="px-5 py-4 text-green-400">
                    {formatNumber(item.checked_in)}
                  </td>
                  <td className="px-5 py-4 text-amber-400">
                    {formatNumber(item.absent)}
                  </td>
                  {label === "programme" && (
                    <td className="px-5 py-4 text-[#D5B56A]">
                      {formatPercent(item.attendance_percentage ?? 0)}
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

export default async function ReportsPage() {
  await connection();

  await requireAdmin();

  const supabase = await createClient();

  const [
    { data: analyticsData, error: analyticsError },
    { data: attendanceData, error: attendanceError },
  ] = await Promise.all([
    supabase.rpc("admin_get_analytics"),
    supabase.rpc("admin_get_attendance_analytics"),
  ]);

  const analytics = analyticsData as Analytics | null;
  const attendance = attendanceData as AttendanceAnalytics | null;

  const monthly = analytics?.monthly_registrations ?? [];

  const monthlyMaximum = Math.max(
    ...monthly.map((item) => item.count),
    1
  );

  const summaryCards = [
    {
      title: "Total Registrations",
      value: analytics?.total_registrations ?? 0,
      color: "text-[#D5B56A]",
    },
    {
      title: "Confirmed",
      value: analytics?.confirmed_registrations ?? 0,
      color: "text-green-400",
    },
    {
      title: "Pending",
      value: analytics?.pending_registrations ?? 0,
      color: "text-amber-400",
    },
    {
      title: "Cancelled",
      value: analytics?.cancelled_registrations ?? 0,
      color: "text-red-400",
    },
    {
      title: "Total Programmes",
      value: analytics?.total_programmes ?? 0,
      color: "text-[#D5B56A]",
    },
    {
      title: "Active Programmes",
      value: analytics?.active_programmes ?? 0,
      color: "text-green-400",
    },
  ];

  const attendanceCards = [
    {
      title: "Confirmed Participants",
      value: attendance?.total_confirmed ?? 0,
      color: "text-[#D5B56A]",
    },
    {
      title: "Participants Checked In",
      value: attendance?.total_checked_in ?? 0,
      color: "text-green-400",
    },
    {
      title: "Participants Absent",
      value: attendance?.total_absent ?? 0,
      color: "text-amber-400",
    },
    {
      title: "Attendance Percentage",
      value: formatPercent(attendance?.attendance_percentage ?? 0),
      color: "text-[#D5B56A]",
    },
  ];

  return (
    <main className="min-h-screen bg-[#100B12] px-5 py-10 text-white sm:px-10">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}
        <ScrollReveal direction="up">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-3">
              <Image
                src="/images/cci-logo.png"
                alt="Covenant Chapel International logo"
                width={56}
                height={56}
                className="h-14 w-14 rounded-full border border-[#D5B56A]/30 bg-white object-contain p-1 transition duration-500 hover:scale-110 hover:shadow-[0_0_20px_rgba(213,181,106,0.35)]"
                priority
              />

              <div>
                <p className="text-sm font-bold tracking-wide text-white">
                  COVENANT CHAPEL INTERNATIONAL
                </p>
                <p className="mt-1 text-xs text-[#D5B56A]">
                  CCI Administration Portal
                </p>
              </div>
            </div>

            <Link
              href="/admin"
              className="cci-button rounded-lg border border-[#D5B56A]/30 px-4 py-2 text-sm font-medium text-[#D5B56A] transition-all duration-300 hover:bg-[#D5B56A] hover:text-[#21150C]"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </ScrollReveal>

        {/* PAGE INTRODUCTION */}
        <ScrollReveal direction="up" delay={1}>
          <div className="mb-10 mt-12 border-b border-[#D5B56A]/20 pb-8">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D5B56A]">
              CCI Administration
            </p>

            <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
              Reports & Analytics
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">
              Monitor registrations, attendance, programme performance
              and geographical participation across Covenant Chapel
              International.
            </p>
          </div>
        </ScrollReveal>

        {analyticsError ? (
          <ScrollReveal direction="up">
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-300">
              Unable to load registration analytics: {analyticsError.message}
            </div>
          </ScrollReveal>
        ) : !analytics ? (
          <ScrollReveal direction="up">
            <div className="rounded-xl border border-slate-800 bg-[#1C1420] p-5 text-sm text-slate-400">
              No registration analytics data was returned.
            </div>
          </ScrollReveal>
        ) : (
          <>
            {/* REGISTRATION STATISTICS */}
            <ScrollReveal direction="up">
              <section>
                <h2 className="mb-5 text-xl font-bold">
                  Registration Overview
                </h2>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {summaryCards.map((card, index) => (
                    <div
                      key={card.title}
                      style={{ transitionDelay: `${index * 80}ms` }}
                      className="cci-card rounded-2xl border border-[#D5B56A]/20 bg-[#1C1420] p-6 transition-all duration-300 hover:border-[#D5B56A]/50"
                    >
                      <p className="text-sm text-slate-400">
                        {card.title}
                      </p>
                      <p className={`mt-3 text-3xl font-bold ${card.color}`}>
                        {formatNumber(card.value)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </ScrollReveal>

            {/* ATTENDANCE STATISTICS */}
            <ScrollReveal direction="up" delay={1}>
              <section className="mt-12">
                <h2 className="text-xl font-bold">
                  Attendance Overview
                </h2>

                <p className="mt-2 text-sm text-slate-400">
                  Attendance performance among confirmed participants.
                </p>

                {attendanceError ? (
                  <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-300">
                    Unable to load attendance analytics: {attendanceError.message}
                  </div>
                ) : !attendance ? (
                  <div className="mt-6 rounded-xl border border-slate-800 bg-[#1C1420] p-5 text-sm text-slate-400">
                    No attendance analytics data was returned.
                  </div>
                ) : (
                  <>
                    <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                      {attendanceCards.map((card, index) => (
                        <div
                          key={card.title}
                          style={{ transitionDelay: `${index * 80}ms` }}
                          className="cci-card rounded-2xl border border-[#D5B56A]/20 bg-[#1C1420] p-6 transition-all duration-300 hover:border-[#D5B56A]/50"
                        >
                          <p className="text-sm text-slate-400">
                            {card.title}
                          </p>
                          <p className={`mt-3 text-3xl font-bold ${card.color}`}>
                            {typeof card.value === "number"
                              ? formatNumber(card.value)
                              : card.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-8">
                      <ScrollReveal direction="up">
                        <AttendanceBreakdown
                          title="Attendance by Programme"
                          items={attendance.attendance_by_programme ?? []}
                          label="programme"
                        />
                      </ScrollReveal>
                    </div>

                    <div className="mt-8 grid gap-6 lg:grid-cols-2">
                      <ScrollReveal direction="left">
                        <AttendanceBreakdown
                          title="Attendance by State"
                          items={attendance.attendance_by_state ?? []}
                          label="state"
                        />
                      </ScrollReveal>

                      <ScrollReveal direction="right">
                        <AttendanceBreakdown
                          title="Attendance by LGA"
                          items={attendance.attendance_by_lga ?? []}
                          label="lga"
                        />
                      </ScrollReveal>
                    </div>
                  </>
                )}
              </section>
            </ScrollReveal>

            {/* MONTHLY REGISTRATION TRENDS */}
            <ScrollReveal direction="up" delay={1}>
              <section className="cci-card mt-12 rounded-2xl border border-[#D5B56A]/20 bg-[#1C1420] p-6">
                <h2 className="text-lg font-semibold">
                  Monthly Registration Trends
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Registration activity over the last 12 months.
                </p>

                {monthly.length === 0 ? (
                  <p className="mt-6 text-sm text-slate-400">
                    No monthly registration data available.
                  </p>
                ) : (
                  <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
                    {monthly.map((item, index) => (
                      <div
                        key={`${item.month}-${index}`}
                        style={{ transitionDelay: `${index * 60}ms` }}
                        className="rounded-xl bg-[#100B12] p-4 transition-all duration-300 hover:-translate-y-1 hover:border hover:border-[#D5B56A]/30"
                      >
                        <p className="text-xs text-slate-400">
                          {item.month}
                        </p>

                        <p className="mt-2 text-lg font-bold">
                          {formatNumber(item.count)}
                        </p>

                        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-[#D5B56A] transition-all duration-1000"
                            style={{
                              width: `${(item.count / monthlyMaximum) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </ScrollReveal>

            {/* REGISTRATION BREAKDOWNS */}
            <section className="mt-8 grid gap-6 lg:grid-cols-2">
              <ScrollReveal direction="left">
                <Breakdown
                  title="Registrations by Programme"
                  items={analytics.registrations_by_programme ?? []}
                  label="programme"
                />
              </ScrollReveal>

              <ScrollReveal direction="right">
                <Breakdown
                  title="Registrations by State"
                  items={analytics.registrations_by_state ?? []}
                  label="state"
                />
              </ScrollReveal>
            </section>

            {/* REPORT SEARCH AND CSV EXPORT */}
            <ScrollReveal direction="up" delay={1}>
              <ReportsTools
                registrationsByProgramme={analytics.registrations_by_programme ?? []}
                registrationsByState={analytics.registrations_by_state ?? []}
                monthlyRegistrations={analytics.monthly_registrations ?? []}
                attendanceByProgramme={attendance?.attendance_by_programme ?? []}
                attendanceByState={attendance?.attendance_by_state ?? []}
                attendanceByLga={attendance?.attendance_by_lga ?? []}
              />
            </ScrollReveal>

            {/* QUICK LINKS */}
            <ScrollReveal direction="up" delay={2}>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/admin/registrations"
                  className="cci-button rounded-lg border border-[#D5B56A]/30 bg-[#1C1420] px-5 py-3 text-sm font-semibold text-[#D5B56A] transition-all duration-300 hover:border-[#D5B56A] hover:bg-[#261A29]"
                >
                  Manage Registrations →
                </Link>

                <Link
                  href="/admin/attendance"
                  className="cci-button rounded-lg border border-[#D5B56A]/30 bg-[#1C1420] px-5 py-3 text-sm font-semibold text-[#D5B56A] transition-all duration-300 hover:border-[#D5B56A] hover:bg-[#261A29]"
                >
                  Attendance Check-in →
                </Link>

                <Link
                  href="/admin/programmes"
                  className="cci-button rounded-lg border border-[#D5B56A]/30 bg-[#1C1420] px-5 py-3 text-sm font-semibold text-[#D5B56A] transition-all duration-300 hover:border-[#D5B56A] hover:bg-[#261A29]"
                >
                  Manage Programmes →
                </Link>
              </div>
            </ScrollReveal>
          </>
        )}
      </div>
    </main>
  );
}
