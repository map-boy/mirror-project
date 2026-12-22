import { translate, type Locale, type MessageKey } from "@womirror/i18n";
import { createContext, useContext } from "react";

export const LocaleContext = createContext<Locale>("en");

export function useText() {
  const locale = useContext(LocaleContext);
  return (key: MessageKey, values?: Record<string, string | number>) =>
    translate(locale, key, values);
}

export const formatRwf = (amount: number) => `RWF ${amount.toLocaleString("en-US")}`;
