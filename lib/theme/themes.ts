export type ThemeId = "editorial" | "swiss" | "brutalist" | "noir";

export const THEMES: Array<{
  id: ThemeId;
  name: string;
  tagline: string;
  glyph: string;
}> = [
  { id: "editorial", name: "Editorial", tagline: "Library quietude", glyph: "¶" },
  { id: "swiss", name: "Swiss", tagline: "Disciplined grid", glyph: "▮" },
  { id: "brutalist", name: "Brutalist", tagline: "Loud and square", glyph: "■" },
  { id: "noir", name: "Noir", tagline: "Dark luxury", glyph: "◆" },
];

export const DEFAULT_THEME: ThemeId = "editorial";
export const THEME_COOKIE = "lv_theme";

export function isThemeId(v: unknown): v is ThemeId {
  return typeof v === "string" && THEMES.some((t) => t.id === v);
}
