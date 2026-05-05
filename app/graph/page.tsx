import { loadGraph } from "@/lib/notes/graph";
import { readMessages } from "@/lib/i18n/server";
import { GraphCanvas } from "./GraphCanvas";

export const dynamic = "force-dynamic";

export default async function GraphPage() {
  const [data, { t }] = await Promise.all([loadGraph(), readMessages()]);
  const orphans = data.nodes.filter((n) => n.weight === 0).length;

  return (
    <section>
      <header className="mb-10">
        <p className="text-xs uppercase tracking-[0.2em] text-[color:var(--color-ink-faint)]">
          {t.graph.eyebrow(data.nodes.length, data.edges.length, orphans)}
        </p>
        <h1 className="mt-3 font-serif text-3xl leading-tight tracking-tight">
          {t.graph.title}
        </h1>
        <p className="mt-3 max-w-prose text-sm text-[color:var(--color-ink-muted)]">
          {t.graph.body}
        </p>
      </header>
      <GraphCanvas data={data} />
    </section>
  );
}
