import Link from "next/link";
import { desc, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { aiRuns, aiCache } from "@/lib/db/schema";
import { formatUsd } from "@/lib/ai/cost";
import { readMessages } from "@/lib/i18n/server";
import type { Locale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

function formatRel(d: Date, locale: Locale): string {
  const diff = Date.now() - d.getTime();
  const m = Math.floor(diff / 60_000);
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
  const days = Math.floor(h / 24);
  return `${days}d ago`;
}

export default async function AdminPage() {
  const [{ locale, t }, recent, totals, cacheCount] = await Promise.all([
    readMessages(),
    db.select().from(aiRuns).orderBy(desc(aiRuns.createdAt)).limit(50).all(),
    db
      .select({
        total: sql<number>`count(*)`,
        cacheHits: sql<number>`sum(case when cache_hit then 1 else 0 end)`,
        totalCost: sql<number>`sum(cost_micro_usd)`,
        totalTokens: sql<number>`sum(input_tokens + output_tokens)`,
      })
      .from(aiRuns)
      .get(),
    db.select({ c: sql<number>`count(*)` }).from(aiCache).get(),
  ]);

  const total = Number(totals?.total ?? 0);
  const hits = Number(totals?.cacheHits ?? 0);
  const totalCost = Number(totals?.totalCost ?? 0);
  const totalTokens = Number(totals?.totalTokens ?? 0);
  const hitRate = total > 0 ? (hits / total) * 100 : 0;
  const cacheEntries = Number(cacheCount?.c ?? 0);

  return (
    <section>
      <header className="mb-12">
        <p className="text-xs uppercase tracking-[0.2em] text-[color:var(--color-ink-faint)]">
          {t.admin.eyebrow}
        </p>
        <h1 className="mt-3 font-serif text-3xl leading-tight tracking-tight">
          {t.admin.title}
        </h1>
      </header>

      <div className="mb-12 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-[color:var(--color-rule)] bg-[color:var(--color-rule)] sm:grid-cols-4">
        <Stat label={t.admin.statRuns} value={total.toLocaleString()} />
        <Stat
          label={t.admin.statHits}
          value={`${hitRate.toFixed(0)}%`}
          sub={`${hits.toLocaleString()} ${t.admin.of} ${total.toLocaleString()}`}
        />
        <Stat label={t.admin.statTokens} value={totalTokens.toLocaleString()} />
        <Stat
          label={t.admin.statSpent}
          value={formatUsd(totalCost)}
          sub={`${cacheEntries.toLocaleString()} ${t.admin.cached}`}
        />
      </div>

      <h2 className="mb-4 text-xs uppercase tracking-[0.18em] text-[color:var(--color-ink-faint)]">
        {t.admin.recent}
      </h2>

      {recent.length === 0 ? (
        <p className="font-serif text-[color:var(--color-ink-muted)]">
          {t.admin.noRuns}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-[color:var(--color-rule)]">
          <table className="w-full text-sm">
            <thead className="bg-[color:var(--color-surface)] text-xs uppercase tracking-[0.12em] text-[color:var(--color-ink-faint)]">
              <tr>
                <th className="px-4 py-3 text-left font-medium">{t.admin.colWhen}</th>
                <th className="px-4 py-3 text-left font-medium">{t.admin.colTask}</th>
                <th className="px-4 py-3 text-left font-medium">{t.admin.colNote}</th>
                <th className="px-4 py-3 text-left font-medium">{t.admin.colModel}</th>
                <th className="px-4 py-3 text-right font-medium">{t.admin.colTokens}</th>
                <th className="px-4 py-3 text-right font-medium">{t.admin.colCost}</th>
                <th className="px-4 py-3 text-right font-medium">{t.admin.colCache}</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((r) => (
                <tr
                  key={r.id}
                  className="border-t border-[color:var(--color-rule)] transition-colors hover:bg-[color:var(--color-surface)]"
                >
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[color:var(--color-ink-muted)]">
                    {formatRel(r.createdAt, locale)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{r.type}</td>
                  <td className="px-4 py-3">
                    {r.noteSlug ? (
                      <Link
                        href={`/${r.noteSlug}`}
                        className="font-mono text-xs text-[color:var(--color-ink)] transition-colors hover:text-[color:var(--color-accent)]"
                      >
                        {r.noteSlug}
                      </Link>
                    ) : (
                      <span className="font-mono text-xs text-[color:var(--color-ink-faint)]">—</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[color:var(--color-ink-muted)]">
                    {r.model}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs tabular-nums text-[color:var(--color-ink-muted)]">
                    {r.inputTokens + r.outputTokens}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs tabular-nums">
                    {r.cacheHit ? "—" : formatUsd(r.costMicroUsd)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs">
                    {r.cacheHit ? (
                      <span className="text-[color:var(--color-accent)]">{t.admin.cacheHit}</span>
                    ) : (
                      <span className="text-[color:var(--color-ink-faint)]">{t.admin.cacheMiss}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-[color:var(--color-paper)] p-5">
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[color:var(--color-ink-faint)]">
        {label}
      </p>
      <p className="mt-2 font-display text-2xl font-medium tabular-nums">{value}</p>
      {sub ? (
        <p className="mt-1 font-mono text-[10px] text-[color:var(--color-ink-faint)]">{sub}</p>
      ) : null}
    </div>
  );
}
