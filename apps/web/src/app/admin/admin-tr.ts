import en from "./admin-strings.en.json";
import type { AdminLocale } from "./admin-i18n";

let current: AdminLocale = "ar";

/** The language the admin is currently rendered in. */
export function getAdminLocale(): AdminLocale {
  return current;
}

/** Called once per render by AdminDashboard so every module translates in the same language. */
export function setAdminLocale(locale: AdminLocale) {
  current = locale;
}

/** Arabic source text in, translated text out. Unknown strings stay as written. */
export function tr(text: string): string {
  return current === "en" ? (en as Record<string, string>)[text] ?? text : text;
}
