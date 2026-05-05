import { setLocaleAction } from "@/lib/i18n/actions";
import { LOCALES, type Locale, type Messages } from "@/lib/i18n";

type Props = {
  current: Locale;
  t: Messages;
};

export function LocaleSwitcher({ current, t }: Props) {
  return (
    <div className="flex items-center gap-1 rounded-full border border-[color:var(--color-rule)] p-0.5">
      {LOCALES.map((l) => {
        const active = l.id === current;
        return (
          <form key={l.id} action={setLocaleAction}>
            <input type="hidden" name="locale" value={l.id} />
            <button
              type="submit"
              aria-label={t.locale.switchLabel(l.id)}
              aria-pressed={active}
              className={
                "rounded-full px-2 py-0.5 font-mono text-[10px] tabular-nums transition-colors " +
                (active
                  ? "bg-[color:var(--color-accent)] text-[color:var(--color-paper)]"
                  : "text-[color:var(--color-ink-muted)] hover:text-[color:var(--color-accent)]")
              }
            >
              {l.label}
            </button>
          </form>
        );
      })}
    </div>
  );
}
