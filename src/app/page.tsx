
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import ScrollReveal from "@/components/ScrollReveal";

export const instant = false;

export default async function Home() {
  await connection();

  return (
    <main className="min-h-screen bg-[#100b0d] text-white">
      {/* Navigation */}
      <header className="border-b border-white/10 bg-[#100b0d]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-3 cci-link">
            <Image
              src="/images/cci-logo.png"
              alt="Covenant Chapel International logo"
              width={64}
              height={64}
              priority
              className="h-14 w-14 object-contain transition duration-500 hover:scale-105 hover:drop-shadow-[0_0_12px_rgba(213,181,106,0.35)]"
            />
            <div>
              <p className="font-bold tracking-wide text-white">
                COVENANT CHAPEL
              </p>
              <p className="text-xs tracking-[0.25em] text-amber-400">
                INTERNATIONAL
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-slate-300 md:flex">
            <Link href="/" className="cci-link transition-colors duration-300 hover:text-amber-400">
              Home
            </Link>
            <a href="#about" className="cci-link transition-colors duration-300 hover:text-amber-400">
              About Us
            </a>
            <Link
              href="/programmes"
              className="cci-link transition-colors duration-300 hover:text-amber-400"
            >
              Programmes
            </Link>
            <Link
              href="/register"
              className="cci-link transition-colors duration-300 hover:text-amber-400"
            >
              Registration
            </Link>
          </nav>

          <Link
            href="/programmes"
            className="cci-button rounded-full bg-amber-500 px-5 py-2.5 text-sm font-semibold text-black transition duration-300 hover:bg-amber-400"
          >
            Explore Programmes
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#35151e] via-[#170d12] to-[#100b0d]" />
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-amber-500/10 blur-3xl cci-gold-glow" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 py-24 md:grid-cols-2 md:py-32">
          <ScrollReveal direction="left">
            <div>
              <p className="mb-6 text-sm font-semibold uppercase tracking-[0.3em] text-amber-400">
                Covenant Chapel International
              </p>

              <h1 className="max-w-2xl text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
                Welcome to a Place of
                <span className="block text-amber-400">
                  Building a Total Man in Christ, Raising Role Model.
                </span>
              </h1>

              <p className="mt-7 max-w-xl text-lg leading-8 text-slate-300">
                Welcome to Covenant Chapel International (CCI). We invite you
                to connect, grow in faith, build meaningful relationships and
                be part of our community.
              </p>

              <div className="mt-10 flex flex-wrap gap-4">
                <Link
                  href="/programmes"
                  className="cci-button rounded-full bg-amber-500 px-7 py-3.5 font-semibold text-black transition duration-300 hover:bg-amber-400"
                >
                  Discover Our Programmes
                </Link>

                <Link
                  href="/register"
                  className="cci-button rounded-full border border-white/30 px-7 py-3.5 font-semibold text-white transition duration-300 hover:border-amber-400 hover:text-amber-400"
                >
                  Register for an Event
                </Link>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="right" delay={2}>
            <div className="flex justify-center">
              <div className="rounded-full border border-amber-400/30 bg-white/[0.04] p-6 shadow-2xl shadow-amber-950/30 transition duration-700 hover:scale-[1.03] hover:shadow-amber-500/10">
                <Image
                  src="/images/cci-logo.png"
                  alt="Covenant Chapel International emblem"
                  width={380}
                  height={380}
                  priority
                  className="h-auto w-64 object-contain sm:w-80"
                />
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* About */}
      <section id="about" className="bg-[#181014] px-6 py-24">
        <div className="mx-auto max-w-5xl text-center">
          <ScrollReveal>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-amber-400">
              About Us
            </p>

            <h2 className="mt-5 text-3xl font-bold sm:text-4xl">
              Covenant Chapel International
            </h2>

            <p className="mx-auto mt-7 max-w-3xl text-lg leading-9 text-slate-300">
              CCI is a church in Osogbo, Nigeria. Our desire is to provide a
              welcoming environment where people can come together in faith,
              experience fellowship and participate in programmes that
              encourage spiritual growth and community.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* Programmes */}
      <section className="px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <ScrollReveal>
            <div className="text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-amber-400">
                Get Connected
              </p>

              <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
                Explore CCI Programmes
              </h2>

              <p className="mt-5 text-slate-400">
                Discover upcoming programmes and opportunities to participate.
              </p>
            </div>
          </ScrollReveal>

          <div className="mt-14 grid gap-6 md:grid-cols-2">
            <ScrollReveal delay={1}>
              <div className="cci-card h-full rounded-2xl border border-white/10 bg-white/[0.04] p-8">
                <h3 className="text-xl font-semibold text-amber-400">
                  Our Programmes
                </h3>

                <p className="mt-4 leading-7 text-slate-300">
                  Explore available CCI programmes, discover event details
                  and find opportunities to get involved.
                </p>

                <Link
                  href="/programmes"
                  className="cci-link mt-7 inline-block font-semibold text-white transition-colors duration-300 hover:text-amber-400"
                >
                  View Programmes →
                </Link>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={3}>
              <div className="cci-card h-full rounded-2xl border border-white/10 bg-white/[0.04] p-8">
                <h3 className="text-xl font-semibold text-amber-400">
                  Event Registration
                </h3>

                <p className="mt-4 leading-7 text-slate-300">
                  Register for available events and programmes through our
                  online registration platform.
                </p>

                <Link
                  href="/register"
                  className="cci-link mt-7 inline-block font-semibold text-white transition-colors duration-300 hover:text-amber-400"
                >
                  Register Now →
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#0b080a] px-6 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-3">
            <Image
              src="/images/cci-logo.png"
              alt="CCI logo"
              width={48}
              height={48}
              className="h-12 w-12 object-contain"
            />

            <div>
              <p className="font-semibold">
                Covenant Chapel International
              </p>
              <p className="text-sm text-slate-400">
                Builing a Total Man in Christ, Raising Role Model
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-500">
            © {new Date().getFullYear()} Covenant Chapel International.
            All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
