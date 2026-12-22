import { PLAUSIBLE_CM, POINTS, type Body, type Point } from "@womirror/fit-engine";
import { useState, type FormEvent } from "react";
import { useText } from "../shared/i18n";
import { today } from "./today";

interface Props {
  body: Body | null;
  /** On a shop mirror, staff can measure her with the shop's own tape. */
  kiosk: boolean;
  onSave(body: Body): void;
}

export function FitForm({ body: saved, kiosk, onSave }: Props) {
  const t = useText();
  // Camera numbers never appear here. Otherwise a guess of the camera could be saved as a tape's.
  const body = saved?.source === "camera" ? null : saved;
  const [byShop, setByShop] = useState(body?.source === "shop_tape");
  const [values, setValues] = useState<Record<Point, string>>(
    () =>
      Object.fromEntries(POINTS.map((p) => [p, String(body?.cm[p] ?? "")])) as Record<
        Point,
        string
      >,
  );
  const [bad, setBad] = useState<Point[]>([]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cm: Body["cm"] = {};
    const wrong: Point[] = [];
    for (const point of POINTS) {
      const text = values[point].trim().replace(",", ".");
      if (!text) continue; // empty is allowed: the check will say NOT_SURE where it matters
      const value = Number(text);
      const [low, high] = PLAUSIBLE_CM[point];
      if (value >= low && value <= high) cm[point] = value;
      else wrong.push(point);
    }
    setBad(wrong);
    if (wrong[0]) document.getElementById(`fit-${wrong[0]}`)?.focus();
    else {
      onSave({ source: kiosk && byShop ? "shop_tape" : "self_tape", measuredOn: today(), cm });
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      {POINTS.map((point) => {
        const [low, high] = PLAUSIBLE_CM[point];
        const wrong = bad.includes(point);
        return (
          <div className="measure" key={point}>
            <label htmlFor={`fit-${point}`}>{t(`fit.${point}`)}</label>
            <p id={`how-${point}`}>{t(`fit.${point}.how`)}</p>
            <span className="cm">
              <input
                id={`fit-${point}`}
                inputMode="decimal"
                autoComplete="off"
                value={values[point]}
                aria-invalid={wrong}
                aria-describedby={wrong ? `error-${point}` : `how-${point}`}
                onChange={(e) => {
                  setValues({ ...values, [point]: e.target.value });
                }}
              />
              cm
            </span>
            {wrong && (
              <p className="error" id={`error-${point}`}>
                {t("fit.range", { low, high })}
              </p>
            )}
          </div>
        );
      })}
      {kiosk && (
        <label className="filter">
          <input type="checkbox" checked={byShop} onChange={(e) => setByShop(e.target.checked)} />
          {t("fit.shopTape")}
        </label>
      )}
      <button className="primary">{t("fit.save")}</button>
    </form>
  );
}
