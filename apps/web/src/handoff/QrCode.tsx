import { useEffect, useMemo, useRef } from "react";
import { encode } from "uqr";

/** One dark path on white, with the quiet border that phone cameras need. */
export function QrCode({ text, label }: { text: string; label: string }) {
  const { size, path } = useMemo(() => {
    const { data, size } = encode(text, { ecc: "M", border: 3 });
    let path = "";
    data.forEach((row, y) =>
      row.forEach((dark, x) => {
        if (dark) path += `M${x} ${y}h1v1h-1z`;
      }),
    );
    return { size, path };
  }, [text]);
  // Bring the whole code into view, clear of the menu at the bottom.
  const code = useRef<SVGSVGElement>(null);
  useEffect(() => code.current?.scrollIntoView({ block: "center" }), [path]);
  return (
    <svg ref={code} className="qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" shapeRendering="crispEdges" />
    </svg>
  );
}
