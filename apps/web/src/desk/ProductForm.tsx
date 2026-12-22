import type { DeskProduct } from "@womirror/contracts";
import { CATEGORIES, CUTS, REQUIRED_POINTS } from "@womirror/fit-engine";
import { useState, type FormEvent, type ReactNode } from "react";
import { useText } from "../shared/i18n";
import { Refused } from "../shop/api";
import type { DeskApi } from "./desk-api";
import {
  draftOf,
  emptyDraft,
  emptySize,
  fullCm,
  isFlat,
  readDraft,
  type Draft,
  type Problems,
  type SizeDraft,
} from "./draft";
import { smallPhoto } from "./small-photo";

const STRETCH = [0, 4, 15, 25] as const;
const KNOWN_PROBLEMS = [
  "missing",
  "not_plausible",
  "smaller_than_size_before",
  "same_label_twice",
] as const;

interface Props {
  api: DeskApi;
  product: DeskProduct | null;
  onClose(saved: boolean): void;
}

export function ProductForm({ api, product, onClose }: Props) {
  const t = useText();
  const [draft, setDraft] = useState<Draft>(() => (product ? draftOf(product) : emptyDraft()));
  const [photo, setPhoto] = useState<File | null>(null);
  const [problems, setProblems] = useState<Problems>({});
  const [state, setState] = useState<
    "ready" | "saving" | "desk.failed" | "desk.changed" | "desk.fix"
  >("ready");
  const change = (part: Partial<Draft>) => setDraft({ ...draft, ...part });
  const changeSize = (index: number, part: Partial<SizeDraft>) =>
    change({ sizes: draft.sizes.map((s, i) => (i === index ? { ...s, ...part } : s)) });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const result = readDraft(draft);
    if ("problems" in result) {
      setProblems(result.problems);
      return setState("desk.fix");
    }
    setProblems({});
    setState("saving");
    let id: string;
    try {
      id = await api.save(product?.id ?? null, result.input);
    } catch (error) {
      const changed = error instanceof Refused && error.status === 409;
      return setState(changed ? "desk.changed" : "desk.failed");
    }
    try {
      if (photo) await api.photo(id, await smallPhoto(photo));
    } catch {
      window.alert(t("desk.photoFailed")); // the garment itself is saved, so close the form
    }
    onClose(true);
  };

  const say = (path: string) => {
    const problem = problems[path];
    if (problem === undefined) return null;
    const known = KNOWN_PROBLEMS.find((k) => k === problem) ?? "other";
    return (
      <span className="error" id={`problem-${path}`}>
        {t(`problem.${known}`)}
      </span>
    );
  };
  const marks = (path: string) => ({
    "aria-invalid": path in problems,
    "aria-describedby": path in problems ? `problem-${path}` : undefined,
  });
  const box = (label: string, path: string, input: ReactNode) => (
    <label>
      {label}
      {input}
      {say(path)}
    </label>
  );

  return (
    <section className="page">
      <h1>{product ? product.name : t("desk.add")}</h1>
      {product?.paused && <p className="notice">{t("desk.paused")}</p>}
      <form className="order" noValidate onSubmit={(e) => void submit(e)}>
        {box(
          t("desk.name"),
          "name",
          <input
            value={draft.name}
            maxLength={120}
            {...marks("name")}
            onChange={(e) => change({ name: e.target.value })}
          />,
        )}
        {box(
          t("desk.price"),
          "priceRwf",
          <input
            inputMode="numeric"
            value={draft.price}
            {...marks("priceRwf")}
            onChange={(e) => change({ price: e.target.value })}
          />,
        )}
        {box(
          t("desk.category"),
          "category",
          <select
            value={draft.category}
            onChange={(e) => change({ category: e.target.value as Draft["category"] })}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(`category.${c}`)}
              </option>
            ))}
          </select>,
        )}
        {box(
          t("desk.cut"),
          "cut",
          <select
            value={draft.cut}
            onChange={(e) => change({ cut: e.target.value as Draft["cut"] })}
          >
            {CUTS.map((c) => (
              <option key={c} value={c}>
                {t(`cut.${c}`)}
              </option>
            ))}
          </select>,
        )}
        {box(
          t("desk.stretch"),
          "stretchPercent",
          <select
            value={draft.stretch}
            onChange={(e) => change({ stretch: Number(e.target.value) })}
          >
            {STRETCH.map((s) => (
              <option key={s} value={s}>
                {t(`stretch.${s}`)}
              </option>
            ))}
          </select>,
        )}
        {box(
          t("desk.color"),
          "color",
          <input
            type="color"
            value={draft.color}
            onChange={(e) => change({ color: e.target.value })}
          />,
        )}
        <label>
          {t("desk.photo")}
          <input
            type="file"
            accept="image/*"
            aria-describedby="photo-help"
            onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
          />
        </label>
        <p id="photo-help" className="quiet">
          {t("desk.photoHelp")}
        </p>

        <h2>{t("desk.sizes")}</h2>
        <p>{t("desk.measureHelp")}</p>
        {draft.sizes.map((size, i) => (
          <fieldset key={size.row} className="size-row">
            <legend>
              {t("shop.size")} {size.label || i + 1}
            </legend>
            {box(
              t("shop.size"),
              `sizes.${i}.label`,
              <input
                value={size.label}
                maxLength={8}
                {...marks(`sizes.${i}.label`)}
                onChange={(e) => changeSize(i, { label: e.target.value })}
              />,
            )}
            {box(
              t("desk.stock"),
              `sizes.${i}.stock`,
              <input
                inputMode="numeric"
                value={size.stock}
                {...marks(`sizes.${i}.stock`)}
                onChange={(e) => changeSize(i, { stock: e.target.value })}
              />,
            )}
            {REQUIRED_POINTS[draft.category].map((point) => {
              const full = fullCm(point, size.typed[point]);
              const name = t(`fit.${point}`);
              return (
                <div key={point}>
                  {box(
                    `${isFlat(point) ? t("desk.flat", { point: name }) : name} (cm)`,
                    `sizes.${i}.cm.${point}`,
                    <input
                      inputMode="decimal"
                      value={size.typed[point] ?? ""}
                      {...marks(`sizes.${i}.cm.${point}`)}
                      onChange={(e) =>
                        changeSize(i, { typed: { ...size.typed, [point]: e.target.value } })
                      }
                    />,
                  )}
                  {isFlat(point) && full !== undefined && (
                    <p className="quiet">{t("desk.round", { cm: full })}</p>
                  )}
                </div>
              );
            })}
            {draft.sizes.length > 1 && (
              <button
                type="button"
                onClick={() => change({ sizes: draft.sizes.filter((s) => s.row !== size.row) })}
              >
                {t("desk.removeSize")}
              </button>
            )}
          </fieldset>
        ))}
        <button type="button" onClick={() => change({ sizes: [...draft.sizes, emptySize()] })}>
          {t("desk.addSize")}
        </button>
        {state !== "ready" && state !== "saving" && (
          <p className="error" role="alert">
            {t(state)}
          </p>
        )}
        <div className="actions">
          <button className="primary" disabled={state === "saving"}>
            {t("desk.save")}
          </button>
          <button type="button" onClick={() => onClose(false)}>
            {t("scan.cancel")}
          </button>
        </div>
      </form>
    </section>
  );
}
