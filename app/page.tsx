import Link from "next/link";
import { listNotes } from "@/lib/notes/queries";
import { readMessages } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

function formatDate(d: Date, locale: string): string {
  const tag = locale === "th" ? "th-TH" : "en-US";
  return d.toLocaleDateString(tag, { day: "numeric", month: "short", year: "numeric" });
}

export default async function HomePage() {
  const [notes, { locale, t }] = await Promise.all([listNotes(), readMessages()]);

  if (notes.length === 0) {
    return (
      <section className="py-20">
        <p className="font-serif text-2xl leading-snug text-[color:var(--color-ink-muted)]">
          {t.home.emptyHeadline}
        </p>
        <p className="mt-3 text-sm text-[color:var(--color-ink-faint)]">
          {t.home.emptyBody1}{" "}
          <code className="rounded bg-[color:var(--color-surface)] px-1.5 py-0.5 font-mono text-xs">
            ./vault
          </code>{" "}
          {t.home.emptyBody2}
        </p>
      </section>
    );
  }

  return (
    <section>
      <header className="mb-12">
        <p className="text-xs uppercase tracking-[0.2em] text-[color:var(--color-ink-faint)]">
          {t.home.eyebrow(notes.length)}
        </p>
        <h1 className="mt-3 font-serif text-3xl leading-tight tracking-tight">
          {t.home.title}
        </h1>
      </header>

      <ul className="divide-y divide-[color:var(--color-rule)]">
        {notes.map((note) => (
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
                    {note.tags.map((tag) => (
                      <span key={tag} className="font-mono">
                        #{tag}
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
