import en from "./en.json" with { type: "json" };
import fr from "./fr.json" with { type: "json" };
import rw from "./rw.json" with { type: "json" };

export type MessageKey = keyof typeof en;
export const LOCALES = { rw: "Kinyarwanda", en: "English", fr: "Français" } as const;
export type Locale = keyof typeof LOCALES;

/** Typed as complete, so a missing translation fails the typecheck. */
const messages: Record<Locale, Record<MessageKey, string>> = { en, fr, rw };

export function translate(
  locale: Locale,
  key: MessageKey,
  values: Record<string, string | number> = {},
): string {
  return messages[locale][key].replace(/\{(\w+)\}/g, (whole, name: string) =>
    String(values[name] ?? whole),
  );
}

export function pickLocale(wanted: readonly string[]): Locale {
  for (const tag of wanted) {
    const base = tag.toLowerCase().split("-")[0] ?? "";
    if (base in LOCALES) return base as Locale;
  }
  return "en";
}
