import Link from "next/link";
import { listTags } from "@/lib/notes/tags";
import { readMessages } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function TagsPage() {
  const [tags, { t }] = await Promise.all([listTags(), readMessages()]);
  const max = tags[0]?.count ?? 1;

  return (
    <section>
      <header className="mb-12">
        <p className="text-xs uppercase tracking-[0.2em] text-[color:var(--color-ink-faint)]">
          {t.tags.eyebrowCount(tags.length)}
        </p>
        <h1 className="mt-3 font-serif text-3xl leading-tight tracking-tight">
          {t.tags.title}
        </h1>
        <p className="mt-3 max-w-prose text-sm text-[color:var(--color-ink-muted)]">
          {t.tags.body}
        </p>
      </header>

      {tags.length === 0 ? (
        <p className="text-[color:var(--color-ink-muted)]">{t.tags.empty}</p>
      ) : (
        <ul className="flex flex-wrap items-baseline gap-x-6 gap-y-3">
          {tags.map((tag) => {
            const weight = 0.5 + (tag.count / max) * 1.4;
            return (
              <li key={tag.tag}>
                <Link
                  href={`/tags/${encodeURIComponent(tag.tag)}`}
                  className="group inline-flex items-baseline gap-1.5 transition-colors hover:text-[color:var(--color-accent)]"
                  style={{ fontSize: `${weight}rem` }}
                >
                  <span className="font-mono text-[color:var(--color-ink-muted)] group-hover:text-[color:var(--color-accent)]">
                    #
                  </span>
                  <span className="font-serif">{tag.tag}</span>
                  <span className="font-mono text-xs text-[color:var(--color-ink-faint)] tabular-nums">
                    {tag.count}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
