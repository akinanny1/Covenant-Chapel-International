
import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import ProgrammeManager from "./ProgrammeManager";

export const instant = false;

export default async function ProgrammesPage() {
  await requireAdmin();

  const supabase = await createClient();

  const { data: programmes, error } = await supabase
    .from("programmes")
    .select(
      "id, title, slug, description, venue, event_date, registration_deadline, participant_limit, status, published, created_at"
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Unable to load programmes: ${error.message}`);
  }

  return (
    <main className="min-h-screen bg-[#100B12] px-5 py-10 text-white sm:px-10">
      <div className="mx-auto max-w-7xl">

        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-3">
            <Image
              src="/images/cci-logo.png"
              alt="Covenant Chapel International logo"
              width={56}
              height={56}
              className="h-14 w-14 rounded-full border border-[#D5B56A]/30 bg-white object-contain p-1"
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
            className="rounded-lg border border-[#D5B56A]/30 px-4 py-2 text-sm font-medium text-[#D5B56A] transition hover:bg-[#D5B56A] hover:text-[#21150C]"
          >
            ← Back to Dashboard
          </Link>
        </div>

        <div className="mt-12 border-b border-[#D5B56A]/20 pb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D5B56A]">
            CCI Administration
          </p>

          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
            Programme Management
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">
            Create, organize and manage national events and programmes.
            Configure programme details, registration deadlines and
            participant limits.
          </p>
        </div>

        <div className="mt-10">
          <ProgrammeManager programmes={programmes ?? []} />
        </div>

      </div>
    </main>
  );
}
