import { cookies } from "next/headers";
import { DEFAULT_THEME, THEME_COOKIE, isThemeId, type ThemeId } from "./themes";

export async function readTheme(): Promise<ThemeId> {
  const store = await cookies();
  const v = store.get(THEME_COOKIE)?.value;
  return isThemeId(v) ? v : DEFAULT_THEME;
}
