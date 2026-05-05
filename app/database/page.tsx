import Link from "next/link";
import { listDatabase, type DbFilters } from "@/lib/notes/database";
import { listTags } from "@/lib/notes/tags";
import { readMessages } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

function formatDate(d: Date, locale: string): string {
  const tag = locale === "th" ? "th-TH" : "en-US";
  return d.toLocaleDateString(tag, { day: "numeric", month: "short", year: "numeric" });
}

function buildHref(base: Record<string, string | undefined>, override: Record<string, string | undefined>) {
  const merged = { ...base, ...override };
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) {
    if (v) params.set(k, v);
  }
  const qs = params.toString();
  return qs ? `/database?${qs}` : "/database";
}

export default async function DatabasePage(props: PageProps<"/database">) {
  const sp = await props.searchParams;

  const tagParam = typeof sp.tag === "string" ? sp.tag : undefined;
  const publicParam = sp.public === "1" ? "1" : undefined;
  const reviewParam = sp.review === "1" ? "1" : undefined;
  const sortParam = (sp.sort === "title" ? "title" : "updated") as "title" | "updated";
  const dirParam = (sp.dir === "asc" ? "asc" : "desc") as "asc" | "desc";

  const filters: DbFilters = {
    tag: tagParam,
    publicOnly: publicParam === "1",
    reviewOnly: reviewParam === "1",
    sort: sortParam,
    dir: dirParam,
  };

  const [rows, tags, { locale, t }] = await Promise.all([
    listDatabase(filters),
    listTags(),
    readMessages(),
  ]);

  const baseQuery: Record<string, string | undefined> = {
    tag: tagParam,
    public: publicParam,
    review: reviewParam,
    sort: sortParam !== "updated" ? sortParam : undefined,
    dir: dirParam !== "desc" ? dirParam : undefined,
  };

  function sortLink(col: "title" | "updated"): string {
    const nextDir = sortParam === col && dirParam === "desc" ? "asc" : "desc";
    return buildHref(baseQuery, {
      sort: col === "updated" ? undefined : col,
      dir: nextDir === "desc" ? undefined : nextDir,
    });
  }

  const sortIndicator = (col: "title" | "updated") => {
    if (sortParam !== col) return "";
    return dirParam === "desc" ? " ↓" : " ↑";
  };

  return (
    <section>
      <header className="mb-10">
        <p className="text-xs uppercase tracking-[0.2em] text-[color:var(--color-ink-faint)]">
          {t.common.rows(rows.length)}
        </p>
        <h1 className="mt-3 font-serif text-3xl leading-tight tracking-tight">
          {t.database.title}
        </h1>
      </header>

      <div className="mb-6 flex flex-wrap items-center gap-3 text-sm">
        <span className="text-xs uppercase tracking-[0.16em] text-[color:var(--color-ink-faint)]">
          {t.database.filterLabel}
        </span>

        <Link
          href={buildHref(baseQuery, { public: publicParam === "1" ? undefined : "1" })}
          className={
            "rounded-full border px-3 py-1 font-mono text-xs transition-colors " +
            (publicParam === "1"
              ? "border-[color:var(--color-accent)] bg-[color:var(--color-accent-soft)] text-[color:var(--color-accent)]"
              : "border-[color:var(--color-rule)] text-[color:var(--color-ink-muted)] hover:border-[color:var(--color-accent)] hover:text-[color:var(--color-accent)]")
          }
        >
          {t.database.publicOnly}
        </Link>

        <Link
          href={buildHref(baseQuery, { review: reviewParam === "1" ? undefined : "1" })}
          className={
            "rounded-full border px-3 py-1 font-mono text-xs transition-colors " +
            (reviewParam === "1"
              ? "border-[color:var(--color-accent)] bg-[color:var(--color-accent-soft)] text-[color:var(--color-accent)]"
              : "border-[color:var(--color-rule)] text-[color:var(--color-ink-muted)] hover:border-[color:var(--color-accent)] hover:text-[color:var(--color-accent)]")
          }
        >
          {t.database.reviewOnly}
        </Link>

        {tagParam ? (
          <Link
            href={buildHref(baseQuery, { tag: undefined })}
            className="rounded-full border border-[color:var(--color-accent)] bg-[color:var(--color-accent-soft)] px-3 py-1 font-mono text-xs text-[color:var(--color-accent)]"
          >
            #{tagParam} ✕
          </Link>
        ) : null}

        {!tagParam ? (
          <details className="relative">
            <summary className="cursor-pointer rounded-full border border-[color:var(--color-rule)] px-3 py-1 font-mono text-xs text-[color:var(--color-ink-muted)] hover:border-[color:var(--color-accent)] hover:text-[color:var(--color-accent)]">
              {t.database.pickTag}
            </summary>
            <div className="absolute left-0 top-9 z-10 max-h-64 w-56 overflow-auto rounded-md border border-[color:var(--color-rule)] bg-[color:var(--color-surface-raised)] p-2 shadow-lg">
              {tags.length === 0 ? (
                <p className="px-2 py-1 text-xs text-[color:var(--color-ink-faint)]">
                  No tags yet
                </p>
              ) : (
                <ul className="space-y-0.5">
                  {tags.map((t) => (
                    <li key={t.tag}>
                      <Link
                        href={buildHref(baseQuery, { tag: t.tag })}
                        className="flex items-center justify-between rounded px-2 py-1 font-mono text-xs hover:bg-[color:var(--color-accent-soft)] hover:text-[color:var(--color-accent)]"
                      >
                        <span>#{t.tag}</span>
                        <span className="text-[color:var(--color-ink-faint)] tabular-nums">
                          {t.count}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </details>
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-md border border-[color:var(--color-rule)]">
        <table className="w-full font-sans text-sm">
          <thead className="bg-[color:var(--color-surface)] text-xs uppercase tracking-[0.12em] text-[color:var(--color-ink-faint)]">
            <tr>
              <th className="px-4 py-3 text-left font-medium">
                <Link
                  href={sortLink("title")}
                  className="transition-colors hover:text-[color:var(--color-accent)]"
                >
                  {t.database.headerTitle}
                  {sortIndicator("title")}
                </Link>
              </th>
              <th className="px-4 py-3 text-left font-medium">{t.database.headerTags}</th>
              <th className="px-4 py-3 text-left font-medium">{t.database.headerFlags}</th>
              <th className="px-4 py-3 text-left font-medium">{t.database.headerSources}</th>
              <th className="px-4 py-3 text-left font-medium">
                <Link
                  href={sortLink("updated")}
                  className="transition-colors hover:text-[color:var(--color-accent)]"
                >
                  {t.database.headerUpdated}
                  {sortIndicator("updated")}
                </Link>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-12 text-center text-[color:var(--color-ink-muted)]"
                >
                  {t.database.empty}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.slug}
                  className="border-t border-[color:var(--color-rule)] transition-colors hover:bg-[color:var(--color-surface)]"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/${row.slug}`}
                      className="font-serif text-base font-medium text-[color:var(--color-ink)] transition-colors hover:text-[color:var(--color-accent)]"
                    >
                      {row.title}
                    </Link>
                    <p className="mt-0.5 font-mono text-[10px] text-[color:var(--color-ink-faint)]">
                      {row.slug}
                    </p>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="flex flex-wrap gap-1.5">
                      {row.tags.map((t) => (
                        <Link
                          key={t}
                          href={`/tags/${encodeURIComponent(t)}`}
                          className="font-mono text-xs text-[color:var(--color-ink-muted)] transition-colors hover:text-[color:var(--color-accent)]"
                        >
                          #{t}
                        </Link>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="flex gap-2 text-xs">
                      {row.isPublic ? (
                        <span className="rounded bg-[color:var(--color-accent-soft)] px-1.5 py-0.5 font-mono text-[color:var(--color-accent)]">
                          {t.common.public}
                        </span>
                      ) : null}
                      {row.isReview ? (
                        <span className="rounded bg-[color:var(--color-surface)] px-1.5 py-0.5 font-mono text-[color:var(--color-ink-muted)]">
                          {t.common.review}
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    {row.sources.length === 0 ? (
                      <span className="text-[color:var(--color-ink-faint)]">—</span>
                    ) : (
                      <ul className="space-y-0.5 font-mono text-[11px] text-[color:var(--color-ink-muted)]">
                        {row.sources.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 align-top font-mono text-xs tabular-nums text-[color:var(--color-ink-faint)]">
                    {formatDate(row.updatedAt, locale)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
