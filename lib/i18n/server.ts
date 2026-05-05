import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, getMessages, isLocale, type Locale } from "./index";

export async function readLocale(): Promise<Locale> {
  const store = await cookies();
  const v = store.get(LOCALE_COOKIE)?.value;
  return isLocale(v) ? v : DEFAULT_LOCALE;
}

export async function readMessages() {
  const locale = await readLocale();
  return { locale, t: getMessages(locale) };
}
