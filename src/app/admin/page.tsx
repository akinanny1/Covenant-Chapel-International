
import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/admin";
import { logoutAdmin } from "./actions";
import { connection } from "next/server";
import ScrollReveal from "@/components/ScrollReveal";

export const instant = false;

export default async function AdminDashboard() {
  await connection();

  const admin = await requireAdmin();

  const dashboardItems = [
    {
      title: "Registration Management",
      description:
        "View, search, filter and manage participant registrations, check-in and attendance records.",
      href: "/admin/registrations",
      available: true,
    },
    {
      title: "Programme Management",
      description:
        "Create, edit, publish and manage church programmes and events.",
      href: "/admin/programmes",
      available: true,
    },
    {
      title: "Administrators",
      description:
        "Manage administrative accounts, permissions and assigned roles.",
      href: "/admin/administrators",
      available: true,
    },
    {
      title: "Reports & Analytics",
      description:
        "View registration statistics, programme performance and participation reports.",
      href: "/admin/reports",
      available: true,
    },
    {
      title: "QR Code Management",
      description:
        "Manage the permanent registration QR code and its registration destination.",
      href: "/admin/qr-code",
      available: true,
    },
  ];

  const geographyLinks = [
    { title: "States Management", href: "/admin/geography/states" },
    { title: "LGA Management", href: "/admin/geography/lgas" },
    { title: "Ward Management", href: "/admin/geography/wards" },
    { title: "Settlement Management", href: "/admin/geography/settlements" },
    { title: "Bulk Geography Activation", href: "/admin/geography/activate" },
  ];

  return (
    <main className="min-h-screen bg-[#100B12] text-white">
      <header className="border-b border-[#D5B56A]/20 bg-[#160E17] px-6 py-5">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <Link href="/" className="group flex items-center gap-4">
            <Image
              src="/images/cci-logo.png"
              alt="Covenant Chapel International logo"
              width={64}
              height={64}
              className="h-16 w-16 rounded-full border border-[#D5B56A]/30 bg-white object-contain p-1 transition duration-500 group-hover:scale-105 group-hover:shadow-[0_0_20px_rgba(213,181,106,0.25)]"
              priority
            />

            <div>
              <h1 className="text-xl font-bold tracking-wide">
                COVENANT CHAPEL INTERNATIONAL
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                CCI Administration Portal
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-4">
            <span className="rounded-full border border-green-500/30 bg-green-500/10 px-3 py-1 text-xs font-medium text-green-400">
              Administrator Active
            </span>

            <form action={logoutAdmin}>
              <button
                type="submit"
                className="cci-button rounded-lg border border-white/10 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-red-500 hover:bg-red-500/10 hover:text-red-400"
              >
                Sign Out
              </button>
            </form>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-12">
        <ScrollReveal direction="up">
          <div className="mb-12">
            <p className="text-sm text-slate-400">Welcome back,</p>

            <h2 className="mt-2 text-3xl font-bold">
              {admin.fullName}
            </h2>

            <p className="mt-2 text-sm text-[#D5B56A]">
              Role: {admin.role.replaceAll("_", " ").toUpperCase()}
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal direction="up" delay={1}>
          <div className="mb-8">
            <h2 className="text-xl font-bold">
              CCI Management Modules
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Access and manage the administrative operations of Covenant Chapel International.
            </p>
          </div>
        </ScrollReveal>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <ScrollReveal direction="up" delay={1}>
            <div className="cci-card h-full rounded-2xl border border-[#D5B56A]/30 bg-[#1C1420] p-6 transition hover:border-[#D5B56A]/60">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">
                  Geographical Management
                </h3>

                <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-400">
                  Available
                </span>
              </div>

              <p className="mt-3 text-sm leading-6 text-slate-400">
                Review and manage geographical locations, states, local
                government areas, wards, towns, villages and communities.
              </p>

              <div className="mt-6 space-y-3">
                {geographyLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="cci-link flex items-center justify-between rounded-lg border border-white/10 bg-[#100B12] px-4 py-3 text-sm text-slate-200 transition hover:border-[#D5B56A] hover:text-[#D5B56A]"
                  >
                    {link.title}
                    <span>→</span>
                  </Link>
                ))}
              </div>
            </div>
          </ScrollReveal>

          {dashboardItems.map((item, index) => (
            <ScrollReveal
              key={item.title}
              direction="up"
              delay={((index + 2) % 6) as 0 | 1 | 2 | 3 | 4 | 5}
            >
              <div
                className={`cci-card h-full rounded-2xl border bg-[#1C1420] p-6 transition ${
                  item.available
                    ? "border-[#D5B56A]/30 hover:border-[#D5B56A]/60"
                    : "border-white/10"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-lg font-semibold">
                    {item.title}
                  </h3>

                  {item.available ? (
                    <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-400">
                      Available
                    </span>
                  ) : (
                    <span className="rounded-full bg-slate-700/50 px-3 py-1 text-xs font-medium text-slate-400">
                      Pending
                    </span>
                  )}
                </div>

                <p className="mt-3 text-sm leading-6 text-slate-400">
                  {item.description}
                </p>

                {item.available && item.href ? (
                  <Link
                    href={item.href}
                    className="cci-button mt-6 flex items-center justify-between rounded-lg border border-[#D5B56A]/30 bg-[#D5B56A]/10 px-4 py-3 text-sm font-semibold text-[#D5B56A] transition hover:bg-[#D5B56A] hover:text-[#21150C]"
                  >
                    Open Module
                    <span>→</span>
                  </Link>
                ) : (
                  <span className="mt-6 inline-block text-xs text-slate-500">
                    Coming in the next development stages
                  </span>
                )}
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>
    </main>
  );
}
