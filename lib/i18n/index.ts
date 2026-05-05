import { en } from "./messages.en";
import { th } from "./messages.th";

export type Locale = "en" | "th";
export const LOCALE_COOKIE = "lv_locale";
export const DEFAULT_LOCALE: Locale = "en";

export const LOCALES: Array<{ id: Locale; label: string }> = [
  { id: "en", label: "EN" },
  { id: "th", label: "TH" },
];

export function isLocale(v: unknown): v is Locale {
  return v === "en" || v === "th";
}

export function getMessages(locale: Locale) {
  return locale === "th" ? th : en;
}

export type { Messages } from "./messages.en";
