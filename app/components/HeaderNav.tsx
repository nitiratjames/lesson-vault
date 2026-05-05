import Link from "next/link";
import { dueCountSafe } from "@/lib/srs/flashcards";
import { inboxOpenCount } from "@/lib/inbox/queries";
import type { Messages } from "@/lib/i18n";

type Item = { href: string; key: keyof Messages["nav"]; badge?: "review" | "inbox" };

const ITEMS: Item[] = [
  { href: "/", key: "index" },
  { href: "/tags", key: "tags" },
  { href: "/database", key: "database" },
  { href: "/graph", key: "graph" },
  { href: "/review", key: "review", badge: "review" },
  { href: "/inbox", key: "inbox", badge: "inbox" },
  { href: "/admin", key: "admin" },
];

type Props = {
  t: Messages;
};

export async function HeaderNav({ t }: Props) {
  const [due, openFlags] = await Promise.all([dueCountSafe(), inboxOpenCount()]);

  function badgeCount(kind: Item["badge"]): number {
    if (kind === "review") return due;
    if (kind === "inbox") return openFlags;
    return 0;
  }

  return (
    <nav className="flex items-center gap-5 text-sm">
      {ITEMS.map((item) => {
        const n = badgeCount(item.badge);
        return (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-baseline gap-1.5 text-[color:var(--color-ink-muted)] transition-colors hover:text-[color:var(--color-accent)]"
          >
            <span>{t.nav[item.key]}</span>
            {item.badge && n > 0 ? (
              <span className="rounded-full bg-[color:var(--color-accent)] px-1.5 py-0 font-mono text-[10px] tabular-nums text-[color:var(--color-paper)]">
                {n}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
