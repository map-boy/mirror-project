/**
 * Looks for photos and videos. The live mirror shows the same layers with CSS, so what she sees is
 * what she gets.
 *
 * A style may add a frame or change the light of the WHOLE picture. It may never change her body,
 * face or skin alone (docs/adr/0011).
 */
export const STYLES = ["clear", "imigongo", "warm", "mono"] as const;
export type Style = (typeof STYLES)[number];

/** Colour laid over the picture. The blend names are the same in CSS and in canvas. */
export const TINT: Partial<Record<Style, { color: string; blend: "soft-light" | "saturation" }>> = {
  warm: { color: "rgb(255 150 60 / 0.45)", blend: "soft-light" },
  mono: { color: "rgb(128 128 128)", blend: "saturation" },
};

/** Height of the imigongo band, as a share of the picture's width. */
export const BAND = 0.075;

export function paintStyle(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  style: Style,
): void {
  const tint = TINT[style];
  if (tint) {
    ctx.globalCompositeOperation = tint.blend;
    ctx.fillStyle = tint.color;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = "source-over";
  }
  if (style === "imigongo") {
    const band = width * BAND;
    zigzag(ctx, width, band);
    ctx.save();
    ctx.translate(0, height);
    ctx.scale(1, -1);
    zigzag(ctx, width, band);
    ctx.restore();
  }
}

/** Soot, white clay and red ochre triangles, pointing into the picture. */
function zigzag(ctx: CanvasRenderingContext2D, width: number, band: number): void {
  ctx.fillStyle = "#15110f";
  ctx.fillRect(0, 0, width, band * 1.15);
  const count = Math.max(1, Math.round(width / (band * 2)));
  const step = width / count;
  const row = (color: string, inset: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      ctx.moveTo(i * step + inset * step, 0);
      ctx.lineTo((i + 0.5) * step, band * (1 - 2 * inset));
      ctx.lineTo((i + 1 - inset) * step, 0);
    }
    ctx.fill();
  };
  row("#f2f4f3", 0);
  row("#a8321f", 0.19);
}
