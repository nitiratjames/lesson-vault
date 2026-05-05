import Link from "next/link";
import { notFound } from "next/navigation";
import { getNoteBySlug } from "@/lib/notes/queries";
import { renderMarkdown } from "@/lib/markdown/render";
import { AiPanel } from "@/app/components/AiPanel";
import { aiAvailable } from "@/lib/ai/router";
import { readMessages } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

function formatDate(d: Date, locale: string): string {
  const tag = locale === "th" ? "th-TH" : "en-US";
  return d.toLocaleDateString(tag, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function NotePage(props: PageProps<"/[...slug]">) {
  const { slug } = await props.params;
  const fullSlug = Array.isArray(slug) ? slug.join("/") : slug;
  const [note, { locale, t }] = await Promise.all([
    getNoteBySlug(fullSlug),
    readMessages(),
  ]);
  if (!note) notFound();

  const html = await renderMarkdown(note.body);
  const isPublic = Boolean(note.frontmatter.public);
  const isReview = Boolean(note.frontmatter.review);
  const ai = aiAvailable();
  const aiOn = ai.anthropic;
  const fmSummary = typeof note.frontmatter.summary === "string" ? note.frontmatter.summary : null;

  return (
    <article className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_16rem]">
      <div>
        <header className="mb-10 border-b border-[color:var(--color-rule)] pb-6">
          <p className="flex flex-wrap items-baseline gap-x-3 text-xs uppercase tracking-[0.18em] text-[color:var(--color-ink-faint)]">
            <span className="font-mono normal-case tracking-normal">
              {note.slug}
            </span>
            {isPublic ? <span className="text-[color:var(--color-accent)]">{t.common.public}</span> : null}
            {isReview ? <span>{t.common.review}</span> : null}
          </p>
          <h1 className="mt-3 font-serif text-3xl font-semibold leading-tight tracking-tight">
            {note.title}
          </h1>
          {note.tags.length > 0 ? (
            <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[color:var(--color-ink-muted)]">
              {note.tags.map((tag) => (
                <span key={tag} className="font-mono">
                  #{tag}
                </span>
              ))}
            </p>
          ) : null}
          {fmSummary ? (
            <p className="mt-5 max-w-prose border-l-2 border-[color:var(--color-accent)] pl-4 font-serif text-base italic leading-relaxed text-[color:var(--color-ink-muted)]">
              {fmSummary}
            </p>
          ) : null}
        </header>

        <div
          className="prose"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>

      <aside className="space-y-8 text-sm lg:sticky lg:top-12 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto lg:self-start lg:pr-1">
        <section>
          <p className="text-xs uppercase tracking-[0.18em] text-[color:var(--color-ink-faint)]">
            {t.note.lastTouched}
          </p>
          <p className="mt-2 font-mono text-xs tabular-nums text-[color:var(--color-ink-muted)]">
            {formatDate(note.updatedAt, locale)}
          </p>
        </section>

        <AiPanel slug={note.slug} available={aiOn} t={t} />

        {note.backlinks.length > 0 ? (
          <section>
            <p className="text-xs uppercase tracking-[0.18em] text-[color:var(--color-ink-faint)]">
              {t.note.linkedFrom}
            </p>
            <ul className="mt-3 space-y-2">
              {note.backlinks.map((b) => (
                <li key={b.slug}>
                  <Link
                    href={`/${b.slug}`}
                    className="font-serif text-[color:var(--color-ink)] transition-colors hover:text-[color:var(--color-accent)]"
                  >
                    {b.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </aside>
    </article>
  );
}
