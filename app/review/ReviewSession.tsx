"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Messages } from "@/lib/i18n";

type Card = {
  id: number;
  noteSlug: string;
  question: string;
  answer: string;
  source: "ai" | "manual";
  state: number;
  reps: number;
  lapses: number;
  due: string;
};

type Props = {
  cards: Card[];
  t: Messages;
};

const RATING_STYLES = {
  again: "bg-[oklch(60%_0.18_30)]",
  hard: "bg-[oklch(60%_0.18_55)]",
  good: "bg-[color:var(--color-accent)]",
  easy: "bg-[oklch(55%_0.13_160)]",
} as const;

export function ReviewSession({ cards, t }: Props) {
  const r = t.review;
  const RATINGS = [
    { id: "again" as const, label: r.again, hint: "1m" },
    { id: "hard" as const, label: r.hard, hint: "6m" },
    { id: "good" as const, label: r.good, hint: "10m" },
    { id: "easy" as const, label: r.easy, hint: "4d" },
  ];
  const STATE_LABEL = [r.stateNew, r.stateLearning, r.stateReview, r.stateRelearning];
  const router = useRouter();
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);

  const current = cards[idx] ?? null;
  const total = cards.length;
  const remaining = Math.max(0, total - idx);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (busy || !current) return;
      if (!revealed && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        setRevealed(true);
        return;
      }
      if (revealed) {
        const k = e.key;
        if (k === "1") rate("again");
        else if (k === "2") rate("hard");
        else if (k === "3" || k === " " || k === "Enter") rate("good");
        else if (k === "4") rate("easy");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, current, revealed]);

  async function rate(rating: "again" | "hard" | "good" | "easy") {
    if (!current || busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/flashcard/${current.id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "review", rating }),
      });
      if (!res.ok) throw new Error("Review failed");
      setDone((d) => d + 1);
      setRevealed(false);
      setIdx((i) => i + 1);
    } catch {
      setBusy(false);
      return;
    }
    setBusy(false);
  }

  if (!current) {
    return (
      <div className="grid place-items-center rounded-md border border-dashed border-[color:var(--color-rule)] py-32 text-center">
        <p className="font-serif text-3xl text-[color:var(--color-ink-muted)]">
          {done > 0 ? r.done : r.nothingDue}
        </p>
        {done > 0 ? (
          <p className="mt-2 font-mono text-xs text-[color:var(--color-ink-faint)]">
            {r.reviewedCount(done)}
          </p>
        ) : (
          <p className="mt-2 font-mono text-xs text-[color:var(--color-ink-faint)]">
            {r.helpHint}
          </p>
        )}
        <button
          type="button"
          onClick={() => router.refresh()}
          className="mt-6 rounded-full border border-[color:var(--color-rule)] px-4 py-1 font-mono text-xs text-[color:var(--color-ink-muted)] transition-colors hover:border-[color:var(--color-accent)] hover:text-[color:var(--color-accent)]"
        >
          {t.common.refresh}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[color:var(--color-ink-faint)]">
          {idx + 1} / {total}
        </p>
        <Link
          href={`/${current.noteSlug}`}
          className="font-mono text-[10px] text-[color:var(--color-ink-faint)] transition-colors hover:text-[color:var(--color-accent)]"
        >
          {current.noteSlug} →
        </Link>
      </div>

      <article className="rounded-lg border border-[color:var(--color-rule)] bg-[color:var(--color-surface-raised)] p-8 shadow-sm">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[color:var(--color-ink-faint)]">
          {r.question}
        </p>
        <h2 className="mt-3 font-serif text-2xl leading-snug">{current.question}</h2>

        {revealed ? (
          <div className="mt-8 border-t border-[color:var(--color-rule)] pt-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[color:var(--color-accent)]">
              {r.answer}
            </p>
            <div className="prose mt-3 max-w-none font-serif text-base leading-relaxed">
              {current.answer.split("\n").map((line, i) => (
                <p key={i} className="mb-2">
                  {line}
                </p>
              ))}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="mt-8 rounded-full border border-[color:var(--color-rule)] px-4 py-1.5 font-mono text-xs text-[color:var(--color-ink-muted)] transition-colors hover:border-[color:var(--color-accent)] hover:text-[color:var(--color-accent)]"
          >
            {r.reveal}
          </button>
        )}

        <div className="mt-6 flex items-center justify-between font-mono text-[10px] text-[color:var(--color-ink-faint)]">
          <span>{STATE_LABEL[current.state] ?? "—"}</span>
          <span>
            reps {current.reps} · lapses {current.lapses}
          </span>
        </div>
      </article>

      {revealed ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {RATINGS.map((rating, i) => (
            <button
              key={rating.id}
              type="button"
              onClick={() => rate(rating.id)}
              disabled={busy}
              className={
                "rounded-md py-3 font-mono text-xs uppercase tracking-[0.15em] text-white transition-opacity hover:opacity-90 disabled:opacity-40 " +
                RATING_STYLES[rating.id]
              }
            >
              <span className="font-mono opacity-70">{i + 1}</span>{" "}
              <span className="ml-1">{rating.label}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="text-center font-mono text-[10px] text-[color:var(--color-ink-faint)]">
          {r.keyHint}
        </p>
      )}

      <div className="text-center">
        <p className="font-mono text-[10px] text-[color:var(--color-ink-faint)]">
          {r.remaining(remaining, done)}
        </p>
      </div>
    </div>
  );
}
