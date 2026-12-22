import type { Verdict as V } from "@womirror/fit-engine";
import { useText } from "../shared/i18n";

const MARK: Record<V, string> = { FITS: "✓", DOES_NOT_FIT: "✕", NOT_SURE: "?" };

/** Always a mark plus words, so it does not depend on seeing colour. */
export function Verdict({ verdict, size }: { verdict: V; size?: string | null | undefined }) {
  const t = useText();
  return (
    <span className={`verdict ${verdict}`}>
      <span aria-hidden="true">{MARK[verdict]}</span> {t(`verdict.${verdict}`)}
      {size ? ` · ${size}` : ""}
    </span>
  );
}
