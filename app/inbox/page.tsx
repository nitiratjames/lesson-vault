import Link from "next/link";
import { listInbox } from "@/lib/inbox/queries";
import { fetcherStats } from "@/lib/fetcher";
import { readMessages } from "@/lib/i18n/server";
import type { Locale } from "@/lib/i18n";
import { FlagActions, RunButton } from "./InboxActions";

export const dynamic = "force-dynamic";

const SEVERITY_STYLE: Record<string, string> = {
  info: "bg-[oklch(94%_0.04_230)] text-[oklch(40%_0.13_230)]",
  minor: "bg-[oklch(94%_0.04_80)] text-[oklch(45%_0.13_80)]",
  major: "bg-[oklch(94%_0.04_50)] text-[oklch(45%_0.18_50)]",
  breaking: "bg-[oklch(94%_0.04_30)] text-[oklch(45%_0.18_30)]",
};

function formatRel(d: Date, locale: Locale): string {
  const m = Math.floor((Date.now() - d.getTime()) / 60_000);
  if (locale === "th") {
    if (m < 1) return "เมื่อกี้";
    if (m < 60) return `${m} นาทีก่อน`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h} ชั่วโมงก่อน`;
    return `${Math.floor(h / 24)} วันก่อน`;
  }
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default async function InboxPage() {
  const [items, stats, { locale, t }] = await Promise.all([
    listInbox("open"),
    fetcherStats(),
    readMessages(),
  ]);

  return (
    <section>
      <header className="mb-10">
        <p className="text-xs uppercase tracking-[0.2em] text-[color:var(--color-ink-faint)]">
          {t.inbox.eyebrow}
        </p>
        <h1 className="mt-3 font-serif text-3xl leading-tight tracking-tight">
          {t.inbox.title}
        </h1>
        <p className="mt-3 max-w-prose text-sm text-[color:var(--color-ink-muted)]">
          {t.inbox.body}
        </p>
      </header>

      <div className="mb-12 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-[color:var(--color-rule)] bg-[color:var(--color-rule)] sm:grid-cols-4">
        <Stat label={t.inbox.statOpen} value={items.length.toLocaleString()} />
        <Stat label={t.inbox.statSources} value={stats.sources.toLocaleString()} />
        <Stat label={t.inbox.statUpdates} value={stats.updates.toLocaleString()} />
        <Stat
          label={t.inbox.statLastFetch}
          value={stats.lastRunAt ? formatRel(stats.lastRunAt, locale) : t.inbox.never}
        />
      </div>

      <div className="mb-8 flex flex-wrap gap-3">
        <RunButton variant="fetch" t={t} />
        <RunButton variant="check" t={t} />
      </div>

      {items.length === 0 ? (
        <div className="grid place-items-center rounded-md border border-dashed border-[color:var(--color-rule)] py-20 text-center">
          <p className="font-serif text-xl text-[color:var(--color-ink-muted)]">
            {t.inbox.nothingFlagged}
          </p>
          <p className="mt-2 max-w-md font-mono text-xs text-[color:var(--color-ink-faint)]">
            {t.inbox.nothingHint1}{" "}
            <code className="rounded bg-[color:var(--color-surface)] px-1 py-0.5">
              sources:
            </code>{" "}
            {t.inbox.nothingHint2}
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {items.map((item) => (
            <li
              key={item.id}
              className="rounded-md border border-[color:var(--color-rule)] bg-[color:var(--color-surface-raised)] p-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div className="flex items-baseline gap-3">
                  <span
                    className={
                      "rounded-full px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider " +
                      (SEVERITY_STYLE[item.severity] ?? "")
                    }
                  >
                    {item.severity}
                  </span>
                  <Link
                    href={`/${item.noteSlug}`}
                    className="font-serif text-lg font-medium leading-snug transition-colors hover:text-[color:var(--color-accent)]"
                  >
                    {item.noteTitle}
                  </Link>
                </div>
                <span className="font-mono text-[10px] text-[color:var(--color-ink-faint)]">
                  {formatRel(item.createdAt, locale)}
                </span>
              </div>

              <p className="mt-3 font-serif text-base leading-relaxed">
                {item.summary}
              </p>

              {item.suggestedChange ? (
                <p className="mt-2 border-l-2 border-[color:var(--color-accent)] pl-3 font-serif text-sm italic text-[color:var(--color-ink-muted)]">
                  {item.suggestedChange}
                </p>
              ) : null}

              <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3 text-[10px] font-mono text-[color:var(--color-ink-faint)]">
                <span>
                  {item.source.type}: {item.source.identifier}
                  {item.update?.version ? ` · ${item.update.version}` : ""}
                  {item.update?.url ? (
                    <>
                      {" · "}
                      <a
                        href={item.update.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[color:var(--color-ink-muted)] underline-offset-2 hover:underline"
                      >
                        {t.inbox.view}
                      </a>
                    </>
                  ) : null}
                </span>
                <FlagActions flagId={item.id} t={t} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[color:var(--color-paper)] p-5">
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[color:var(--color-ink-faint)]">
        {label}
      </p>
      <p className="mt-2 font-display text-2xl font-medium tabular-nums">{value}</p>
    </div>
  );
}
