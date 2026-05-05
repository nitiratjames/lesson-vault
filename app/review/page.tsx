import { dueToday, stats } from "@/lib/srs/flashcards";
import { readMessages } from "@/lib/i18n/server";
import { ReviewSession } from "./ReviewSession";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  const [cards, s, { t }] = await Promise.all([dueToday(), stats(), readMessages()]);

  return (
    <section>
      <header className="mb-10">
        <p className="text-xs uppercase tracking-[0.2em] text-[color:var(--color-ink-faint)]">
          {t.review.eyebrow}
        </p>
        <h1 className="mt-3 font-serif text-3xl leading-tight tracking-tight">
          {t.review.title}
        </h1>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[color:var(--color-ink-muted)]">
          <Stat label={t.review.statDue} value={s.due} accent />
          <Stat label={t.review.statReviewedToday} value={s.reviewedToday} />
          <Stat label={t.review.statTotal} value={s.total} />
          <Stat label={t.review.statNew} value={s.byState.new} />
          <Stat label={t.review.statReview} value={s.byState.review} />
          <Stat
            label={t.review.statLearning}
            value={s.byState.learning + s.byState.relearning}
          />
        </div>
      </header>

      <ReviewSession
        cards={cards.map((c) => ({
          id: c.id,
          noteSlug: c.noteSlug,
          question: c.question,
          answer: c.answer,
          source: c.source,
          state: c.state,
          reps: c.reps,
          lapses: c.lapses,
          due: c.due.toISOString(),
        }))}
        t={t}
      />
    </section>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <span className="flex items-baseline gap-1.5">
      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[color:var(--color-ink-faint)]">
        {label}
      </span>
      <span
        className={
          "font-display tabular-nums " +
          (accent ? "text-2xl font-medium text-[color:var(--color-accent)]" : "text-base text-[color:var(--color-ink)]")
        }
      >
        {value}
      </span>
    </span>
  );
}
