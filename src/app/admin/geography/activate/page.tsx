
import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/admin";
import GeographyActivation from "./GeographyActivation";
import ScrollReveal from "@/components/ScrollReveal";

export const instant = false;

export default async function GeographyActivationPage() {
  await requireAdmin();

  return (
    <main className="cci-page-enter min-h-screen bg-[#100B12] px-5 py-10 text-white sm:px-10">
      <div className="mx-auto max-w-4xl">

        <ScrollReveal direction="left">
          <Link
            href="/admin"
            className="cci-link text-sm text-[#D5B56A] transition duration-300 hover:text-[#E8CC8B]"
          >
            ← Back to Dashboard
          </Link>
        </ScrollReveal>

        <ScrollReveal direction="up" delay={1}>
          <div className="mt-8 flex items-center gap-4">
            <Image
              src="/images/cci-logo.png"
              alt="Covenant Chapel International logo"
              width={80}
              height={80}
              className="h-20 w-20 object-contain transition duration-500 hover:scale-105 hover:drop-shadow-[0_0_12px_rgba(213,181,106,0.35)]"
              priority
            />

            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#D5B56A]">
                Covenant Chapel International
              </p>

              <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
                Geography Activation
              </h1>
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal direction="up" delay={2}>
          <p className="mt-4 leading-7 text-slate-400">
            Activate imported states, Local Government Areas and wards
            through one authorized administrative operation.
          </p>
        </ScrollReveal>

        <ScrollReveal direction="up" delay={3}>
          <div className="mt-10">
            <GeographyActivation />
          </div>
        </ScrollReveal>

      </div>
    </main>
  );
}
