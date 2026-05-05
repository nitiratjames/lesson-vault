import Link from "next/link";
import { notFound } from "next/navigation";
import { notesByTag } from "@/lib/notes/tags";
import { readMessages } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

function formatDate(d: Date, locale: string): string {
  const tag = locale === "th" ? "th-TH" : "en-US";
  return d.toLocaleDateString(tag, { day: "numeric", month: "short", year: "numeric" });
}

export default async function TagPage(props: PageProps<"/tags/[tag]">) {
  const { tag: rawTag } = await props.params;
  const tag = decodeURIComponent(rawTag);
  const [list, { locale, t }] = await Promise.all([notesByTag(tag), readMessages()]);
  if (list.length === 0) notFound();

  return (
    <section>
      <header className="mb-12">
        <Link
          href="/tags"
          className="text-xs uppercase tracking-[0.18em] text-[color:var(--color-ink-faint)] transition-colors hover:text-[color:var(--color-accent)]"
        >
          {t.tags.backToAll}
        </Link>
        <h1 className="mt-4 flex items-baseline gap-3 font-serif text-3xl leading-tight tracking-tight">
          <span className="font-mono text-[color:var(--color-accent)]">#</span>
          <span>{tag}</span>
          <span className="font-mono text-base text-[color:var(--color-ink-faint)] tabular-nums">
            {list.length}
          </span>
        </h1>
      </header>

      <ul className="divide-y divide-[color:var(--color-rule)]">
        {list.map((note) => (
          <li key={note.slug} className="py-5">
            <Link
              href={`/${note.slug}`}
              className="group flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between"
            >
              <div className="flex-1">
                <h2 className="font-serif text-lg font-medium leading-snug transition-colors group-hover:text-[color:var(--color-accent)]">
                  {note.title}
                </h2>
                {note.tags.length > 0 ? (
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[color:var(--color-ink-faint)]">
                    {note.tags.map((tg) => (
                      <span key={tg} className="font-mono">
                        #{tg}
                      </span>
                    ))}
                  </p>
                ) : null}
              </div>
              <time
                dateTime={note.updatedAt.toISOString()}
                className="font-mono text-xs text-[color:var(--color-ink-faint)] tabular-nums"
              >
                {formatDate(note.updatedAt, locale)}
              </time>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
