import { setThemeAction } from "@/lib/theme/actions";
import { THEMES, type ThemeId } from "@/lib/theme/themes";
import type { Messages } from "@/lib/i18n";

type Props = {
  current: ThemeId;
  t: Messages;
};

export function ThemeSwitcher({ current, t }: Props) {
  const localized = (id: ThemeId): { name: string; tagline: string } => {
    if (id === "editorial") return { name: t.theme.editorial, tagline: t.theme.editorialTagline };
    if (id === "swiss") return { name: t.theme.swiss, tagline: t.theme.swissTagline };
    if (id === "brutalist") return { name: t.theme.brutalist, tagline: t.theme.brutalistTagline };
    return { name: t.theme.noir, tagline: t.theme.noirTagline };
  };

  return (
    <div className="theme-switcher flex items-center gap-1 rounded-full border border-[color:var(--color-rule)] p-0.5">
      {THEMES.map((th) => {
        const active = th.id === current;
        const { name, tagline } = localized(th.id);
        return (
          <form key={th.id} action={setThemeAction}>
            <input type="hidden" name="theme" value={th.id} />
            <button
              type="submit"
              title={`${name} — ${tagline}`}
              aria-label={t.theme.switchLabel(name)}
              aria-pressed={active}
              className={
                "rounded-full px-2.5 py-1 font-mono text-xs transition-colors " +
                (active
                  ? "bg-[color:var(--color-accent)] text-[color:var(--color-paper)]"
                  : "text-[color:var(--color-ink-muted)] hover:text-[color:var(--color-accent)]")
              }
            >
              <span aria-hidden="true">{th.glyph}</span>
              <span className="sr-only">{name}</span>
            </button>
          </form>
        );
      })}
    </div>
  );
}
