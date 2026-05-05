"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Messages } from "@/lib/i18n";

type Props = {
  slug: string;
  available: boolean;
  t: Messages;
};

type ApiError = { error: string };

type SummaryResp = {
  summary: string;
  cacheHit: boolean;
  model: string;
  costMicroUsd: number;
  ms: number;
  applied?: boolean;
};

type TagResp = {
  suggested: string[];
  new: string[];
  current: string[];
  cacheHit: boolean;
  model: string;
  costMicroUsd: number;
  ms: number;
};

type TranslateResp = {
  translation: string;
  target: "th" | "en";
  writtenPath: string | null;
  cacheHit: boolean;
  model: string;
  costMicroUsd: number;
  ms: number;
};

function fmtCost(microUsd: number): string {
  const usd = microUsd / 1_000_000;
  if (usd < 0.0001) return "≈ $0";
  if (usd < 0.01) return `$${usd.toFixed(5)}`;
  return `$${usd.toFixed(3)}`;
}

export function AiPanel({ slug, available, t }: Props) {
  const router = useRouter();

  if (!available) {
    return (
      <section>
        <p className="text-xs uppercase tracking-[0.18em] text-[color:var(--color-ink-faint)]">
          {t.ai.panel}
        </p>
        <p className="mt-3 font-serif text-sm text-[color:var(--color-ink-muted)]">
          {t.ai.setKeyHint1}{" "}
          <code className="rounded bg-[color:var(--color-surface)] px-1.5 py-0.5 font-mono text-xs">
            ANTHROPIC_API_KEY
          </code>{" "}
          {t.ai.setKeyHint2}{" "}
          <code className="rounded bg-[color:var(--color-surface)] px-1.5 py-0.5 font-mono text-xs">
            .env.local
          </code>{" "}
          {t.ai.setKeyHint3}
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <p className="text-xs uppercase tracking-[0.18em] text-[color:var(--color-ink-faint)]">
        {t.ai.panel}
      </p>
      <SummaryAction slug={slug} t={t} onApplied={() => router.refresh()} />
      <TagAction slug={slug} t={t} onApplied={() => router.refresh()} />
      <FlashcardAction slug={slug} t={t} onCreated={() => router.refresh()} />
      <TranslateAction slug={slug} t={t} onWritten={() => router.refresh()} />
    </section>
  );
}

function SummaryAction({ slug, t, onApplied }: { slug: string; t: Messages; onApplied: () => void }) {
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [data, setData] = useState<SummaryResp | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setState("loading");
    setError(null);
    try {
      const res = await fetch("/api/ai/summary", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const json: SummaryResp | ApiError = await res.json();
      if (!res.ok) {
        setError("error" in json ? json.error : "Request failed");
        setState("error");
        return;
      }
      setData(json as SummaryResp);
      setState("ready");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
      setState("error");
    }
  }

  async function apply() {
    setState("loading");
    try {
      const res = await fetch("/api/ai/summary", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, apply: true }),
      });
      if (!res.ok) {
        const json = (await res.json()) as ApiError;
        setError(json.error);
        setState("error");
        return;
      }
      setState("idle");
      setData(null);
      onApplied();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
      setState("error");
    }
  }

  return (
    <div>
      <h3 className="font-serif text-sm font-medium text-[color:var(--color-ink)]">{t.ai.summary}</h3>
      <p className="mt-1 text-xs text-[color:var(--color-ink-faint)]">{t.ai.summarySubtitle}</p>

      {state === "idle" || state === "loading" ? (
        <button
          type="button"
          onClick={run}
          disabled={state === "loading"}
          className="mt-3 rounded-full border border-[color:var(--color-rule)] px-3 py-1 font-mono text-xs text-[color:var(--color-ink-muted)] transition-colors hover:border-[color:var(--color-accent)] hover:text-[color:var(--color-accent)] disabled:opacity-50"
        >
          {state === "loading" ? t.common.thinking : t.ai.summaryGenerate}
        </button>
      ) : null}

      {state === "ready" && data ? (
        <div className="mt-3 space-y-3">
          <p className="font-serif text-sm leading-relaxed text-[color:var(--color-ink)]">
            {data.summary}
          </p>
          <p className="font-mono text-[10px] text-[color:var(--color-ink-faint)]">
            {data.cacheHit ? `${t.common.cacheHit} · ` : ""}
            {data.model} · {fmtCost(data.costMicroUsd)} · {data.ms}ms
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={apply}
              className="rounded-full bg-[color:var(--color-accent)] px-3 py-1 font-mono text-xs text-[color:var(--color-paper)] transition-opacity hover:opacity-90"
            >
              {t.ai.summarySave}
            </button>
            <button
              type="button"
              onClick={() => {
                setState("idle");
                setData(null);
              }}
              className="rounded-full border border-[color:var(--color-rule)] px-3 py-1 font-mono text-xs text-[color:var(--color-ink-muted)]"
            >
              {t.common.dismiss}
            </button>
          </div>
        </div>
      ) : null}

      {state === "error" && error ? (
        <p className="mt-3 font-mono text-xs text-[color:var(--color-accent)]">{error}</p>
      ) : null}
    </div>
  );
}

function TagAction({ slug, t, onApplied }: { slug: string; t: Messages; onApplied: () => void }) {
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [data, setData] = useState<TagResp | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setState("loading");
    setError(null);
    try {
      const res = await fetch("/api/ai/tag", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const json: TagResp | ApiError = await res.json();
      if (!res.ok) {
        setError("error" in json ? json.error : "Request failed");
        setState("error");
        return;
      }
      setData(json as TagResp);
      setPicked(new Set((json as TagResp).new));
      setState("ready");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
      setState("error");
    }
  }

  async function apply() {
    if (picked.size === 0) return;
    setState("loading");
    try {
      const res = await fetch("/api/ai/tag", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, apply: Array.from(picked) }),
      });
      if (!res.ok) {
        const json = (await res.json()) as ApiError;
        setError(json.error);
        setState("error");
        return;
      }
      setState("idle");
      setData(null);
      setPicked(new Set());
      onApplied();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
      setState("error");
    }
  }

  function toggle(tag: string) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  }

  return (
    <div>
      <h3 className="font-serif text-sm font-medium text-[color:var(--color-ink)]">{t.ai.tags}</h3>
      <p className="mt-1 text-xs text-[color:var(--color-ink-faint)]">{t.ai.tagsSubtitle}</p>

      {state === "idle" || state === "loading" ? (
        <button
          type="button"
          onClick={run}
          disabled={state === "loading"}
          className="mt-3 rounded-full border border-[color:var(--color-rule)] px-3 py-1 font-mono text-xs text-[color:var(--color-ink-muted)] transition-colors hover:border-[color:var(--color-accent)] hover:text-[color:var(--color-accent)] disabled:opacity-50"
        >
          {state === "loading" ? t.common.thinking : t.ai.tagsSuggest}
        </button>
      ) : null}

      {state === "ready" && data ? (
        <div className="mt-3 space-y-3">
          {data.new.length === 0 ? (
            <p className="font-mono text-xs text-[color:var(--color-ink-muted)]">
              {t.ai.tagsNoNew}
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {data.suggested.map((tag) => {
                const isNew = data.new.includes(tag);
                const isPicked = picked.has(tag);
                if (!isNew) {
                  return (
                    <span
                      key={tag}
                      className="rounded-full border border-[color:var(--color-rule)] bg-[color:var(--color-surface)] px-2 py-0.5 font-mono text-[10px] text-[color:var(--color-ink-faint)]"
                    >
                      #{tag}
                    </span>
                  );
                }
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggle(tag)}
                    className={
                      "rounded-full border px-2 py-0.5 font-mono text-[10px] transition-colors " +
                      (isPicked
                        ? "border-[color:var(--color-accent)] bg-[color:var(--color-accent-soft)] text-[color:var(--color-accent)]"
                        : "border-[color:var(--color-rule)] text-[color:var(--color-ink-muted)] hover:border-[color:var(--color-accent)]")
                    }
                  >
                    #{tag}
                    {isPicked ? " ✓" : ""}
                  </button>
                );
              })}
            </div>
          )}
          <p className="font-mono text-[10px] text-[color:var(--color-ink-faint)]">
            {data.cacheHit ? `${t.common.cacheHit} · ` : ""}
            {data.model} · {fmtCost(data.costMicroUsd)} · {data.ms}ms
          </p>
          {data.new.length > 0 ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={apply}
                disabled={picked.size === 0}
                className="rounded-full bg-[color:var(--color-accent)] px-3 py-1 font-mono text-xs text-[color:var(--color-paper)] transition-opacity hover:opacity-90 disabled:opacity-30"
              >
                {t.ai.tagsAddCount(picked.size)}
              </button>
              <button
                type="button"
                onClick={() => {
                  setState("idle");
                  setData(null);
                  setPicked(new Set());
                }}
                className="rounded-full border border-[color:var(--color-rule)] px-3 py-1 font-mono text-xs text-[color:var(--color-ink-muted)]"
              >
                {t.common.dismiss}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {state === "error" && error ? (
        <p className="mt-3 font-mono text-xs text-[color:var(--color-accent)]">{error}</p>
      ) : null}
    </div>
  );
}

type FlashcardResp = {
  cards: { q: string; a: string }[];
  duplicates: number;
  cacheHit: boolean;
  model: string;
  costMicroUsd: number;
  ms: number;
};

function FlashcardAction({ slug, t, onCreated }: { slug: string; t: Messages; onCreated: () => void }) {
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [data, setData] = useState<FlashcardResp | null>(null);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setState("loading");
    setError(null);
    try {
      const res = await fetch("/api/ai/flashcard", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const json: FlashcardResp | ApiError = await res.json();
      if (!res.ok) {
        setError("error" in json ? json.error : "Request failed");
        setState("error");
        return;
      }
      const out = json as FlashcardResp;
      setData(out);
      setPicked(new Set(out.cards.map((_, i) => i)));
      setState("ready");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
      setState("error");
    }
  }

  function toggle(i: number) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  async function apply() {
    if (!data || picked.size === 0) return;
    setState("loading");
    try {
      const cards = Array.from(picked).map((i) => data.cards[i]);
      const res = await fetch("/api/ai/flashcard", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, cards }),
      });
      if (!res.ok) {
        const json = (await res.json()) as ApiError;
        setError(json.error);
        setState("error");
        return;
      }
      setState("idle");
      setData(null);
      setPicked(new Set());
      onCreated();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
      setState("error");
    }
  }

  return (
    <div>
      <h3 className="font-serif text-sm font-medium text-[color:var(--color-ink)]">{t.ai.flashcards}</h3>
      <p className="mt-1 text-xs text-[color:var(--color-ink-faint)]">{t.ai.flashcardsSubtitle}</p>

      {state === "idle" || state === "loading" ? (
        <button
          type="button"
          onClick={run}
          disabled={state === "loading"}
          className="mt-3 rounded-full border border-[color:var(--color-rule)] px-3 py-1 font-mono text-xs text-[color:var(--color-ink-muted)] transition-colors hover:border-[color:var(--color-accent)] hover:text-[color:var(--color-accent)] disabled:opacity-50"
        >
          {state === "loading" ? t.common.thinking : t.ai.flashcardsGenerate}
        </button>
      ) : null}

      {state === "ready" && data ? (
        <div className="mt-3 space-y-3">
          {data.cards.length === 0 ? (
            <p className="font-mono text-xs text-[color:var(--color-ink-muted)]">
              {t.ai.flashcardsNoNew}
              {data.duplicates > 0 ? ` (${t.ai.duplicatesSkipped(data.duplicates)})` : ""}
              .
            </p>
          ) : (
            <ul className="space-y-2">
              {data.cards.map((c, i) => {
                const isPicked = picked.has(i);
                return (
                  <li
                    key={i}
                    className={
                      "rounded border p-2 transition-colors " +
                      (isPicked
                        ? "border-[color:var(--color-accent)] bg-[color:var(--color-accent-soft)]"
                        : "border-[color:var(--color-rule)] bg-[color:var(--color-surface)]")
                    }
                  >
                    <label className="flex cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        checked={isPicked}
                        onChange={() => toggle(i)}
                        className="mt-0.5 accent-[color:var(--color-accent)]"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-serif text-sm font-medium leading-snug">{c.q}</p>
                        <p className="mt-1 line-clamp-2 font-serif text-xs text-[color:var(--color-ink-muted)]">
                          {c.a}
                        </p>
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="font-mono text-[10px] text-[color:var(--color-ink-faint)]">
            {data.cacheHit ? `${t.common.cacheHit} · ` : ""}
            {data.model} · {fmtCost(data.costMicroUsd)} · {data.ms}ms
            {data.duplicates > 0 ? ` · ${t.ai.duplicatesSkipped(data.duplicates)}` : ""}
          </p>
          {data.cards.length > 0 ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={apply}
                disabled={picked.size === 0}
                className="rounded-full bg-[color:var(--color-accent)] px-3 py-1 font-mono text-xs text-[color:var(--color-paper)] transition-opacity hover:opacity-90 disabled:opacity-30"
              >
                {t.ai.flashcardsAddCount(picked.size)}
              </button>
              <button
                type="button"
                onClick={() => {
                  setState("idle");
                  setData(null);
                  setPicked(new Set());
                }}
                className="rounded-full border border-[color:var(--color-rule)] px-3 py-1 font-mono text-xs text-[color:var(--color-ink-muted)]"
              >
                {t.common.dismiss}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {state === "error" && error ? (
        <p className="mt-3 font-mono text-xs text-[color:var(--color-accent)]">{error}</p>
      ) : null}
    </div>
  );
}

function TranslateAction({ slug, t, onWritten }: { slug: string; t: Messages; onWritten: () => void }) {
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [data, setData] = useState<TranslateResp | null>(null);
  const [target, setTarget] = useState<"th" | "en">("th");
  const [error, setError] = useState<string | null>(null);

  async function run(write: boolean) {
    setState("loading");
    setError(null);
    try {
      const res = await fetch("/api/ai/translate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, target, write }),
      });
      const json: TranslateResp | ApiError = await res.json();
      if (!res.ok) {
        setError("error" in json ? json.error : "Request failed");
        setState("error");
        return;
      }
      setData(json as TranslateResp);
      setState("ready");
      if (write) onWritten();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
      setState("error");
    }
  }

  return (
    <div>
      <h3 className="font-serif text-sm font-medium text-[color:var(--color-ink)]">{t.ai.translate}</h3>
      <p className="mt-1 text-xs text-[color:var(--color-ink-faint)]">{t.ai.translateSubtitle}</p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-full border border-[color:var(--color-rule)] p-0.5 font-mono text-[10px]">
          {(["th", "en"] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setTarget(lang)}
              className={
                "rounded-full px-2 py-0.5 transition-colors " +
                (target === lang
                  ? "bg-[color:var(--color-accent)] text-[color:var(--color-paper)]"
                  : "text-[color:var(--color-ink-muted)] hover:text-[color:var(--color-accent)]")
              }
            >
              → {lang.toUpperCase()}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => run(false)}
          disabled={state === "loading"}
          className="rounded-full border border-[color:var(--color-rule)] px-3 py-1 font-mono text-xs text-[color:var(--color-ink-muted)] transition-colors hover:border-[color:var(--color-accent)] hover:text-[color:var(--color-accent)] disabled:opacity-50"
        >
          {state === "loading" ? t.ai.translatePreviewing : t.ai.translatePreview}
        </button>
      </div>

      {state === "ready" && data ? (
        <div className="mt-3 space-y-3">
          <details className="rounded border border-[color:var(--color-rule)] bg-[color:var(--color-surface)] p-3">
            <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-[0.16em] text-[color:var(--color-ink-faint)]">
              {t.ai.translatePreviewLabel(data.translation.length)}
            </summary>
            <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[color:var(--color-ink)]">
              {data.translation}
            </pre>
          </details>
          <p className="font-mono text-[10px] text-[color:var(--color-ink-faint)]">
            {data.cacheHit ? `${t.common.cacheHit} · ` : ""}
            {data.model} · {fmtCost(data.costMicroUsd)} · {data.ms}ms
            {data.writtenPath ? ` · ${t.ai.translateSavedTo(data.writtenPath)}` : ""}
          </p>
          {!data.writtenPath ? (
            <button
              type="button"
              onClick={() => run(true)}
              className="rounded-full bg-[color:var(--color-accent)] px-3 py-1 font-mono text-xs text-[color:var(--color-paper)] transition-opacity hover:opacity-90"
            >
              {t.ai.translateWrite}
            </button>
          ) : null}
        </div>
      ) : null}

      {state === "error" && error ? (
        <p className="mt-3 font-mono text-xs text-[color:var(--color-accent)]">{error}</p>
      ) : null}
    </div>
  );
}
