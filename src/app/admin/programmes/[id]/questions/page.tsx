
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import QuestionsManager from "./QuestionsManager";
import ScrollReveal from "@/components/ScrollReveal";

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

export default async function ProgrammeQuestionsPage({ params }: Props) {
  await requireAdmin();

  const { id } = await params;
  const supabase = await createClient();

  const { data: programme, error } = await supabase
    .from("programmes")
    .select("id, title, slug")
    .eq("id", id)
    .single();

  if (error || !programme) {
    notFound();
  }

  const { data: questions, error: questionsError } = await supabase
    .from("programme_questions")
    .select("*")
    .eq("programme_id", id)
    .order("sort_order", { ascending: true });

  if (questionsError) {
    throw new Error(questionsError.message);
  }

  return (
    <main className="cci-page-enter min-h-screen space-y-8 bg-[#100B12] p-6 text-white">

      <ScrollReveal direction="left">
        <Link
          href="/admin/programmes"
          className="cci-link inline-block text-sm text-[#D5B56A] transition-colors duration-300 hover:text-[#E8CC8B]"
        >
          ← Back to Programme Management
        </Link>
      </ScrollReveal>

      <ScrollReveal direction="up" delay={1}>
        <div className="flex items-center gap-4">
          <Image
            src="/images/cci-logo.png"
            alt="Covenant Chapel International logo"
            width={72}
            height={72}
            priority
            className="h-16 w-16 object-contain transition duration-500 hover:scale-105 hover:drop-shadow-[0_0_12px_rgba(213,181,106,0.35)] sm:h-[72px] sm:w-[72px]"
          />

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D5B56A]">
              Covenant Chapel International
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              Registration Questions
            </h1>
          </div>
        </div>

        <p className="mt-4 text-slate-400">
          Manage custom registration questions for:
        </p>

        <h2 className="mt-2 text-xl font-semibold text-[#E8CC8B]">
          {programme.title}
        </h2>
      </ScrollReveal>

      <ScrollReveal direction="up" delay={2}>
        <QuestionsManager
          programmeId={programme.id}
          initialQuestions={questions ?? []}
        />
      </ScrollReveal>

    </main>
  );
}
