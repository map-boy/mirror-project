import type { DeskProduct } from "@womirror/contracts";
import { formatRwf, useText } from "../shared/i18n";
import { Picture } from "../shop/Picture";

interface Props {
  products: DeskProduct[];
  onAdd(): void;
  onEdit(product: DeskProduct): void;
  onRemove(product: DeskProduct): void;
}

export function DeskClothes({ products, onAdd, onEdit, onRemove }: Props) {
  const t = useText();
  return (
    <>
      <button className="primary" onClick={onAdd}>
        {t("desk.add")}
      </button>
      <ul className="clothes">
        {products.map((p) => (
          <li key={p.id}>
            <Picture product={p} />
            <div>
              <h2>{p.name}</h2>
              <p>
                {formatRwf(p.priceRwf)}
                <br />
                {t("desk.stock")}: {p.sizes.map((s) => `${s.label} ${s.stock}`).join(", ")}
              </p>
              {p.paused && <p className="notice">{t("desk.paused")}</p>}
              <div className="actions">
                <button onClick={() => onEdit(p)} aria-label={`${t("desk.edit")} ${p.name}`}>
                  {t("desk.edit")}
                </button>
                <button onClick={() => onRemove(p)} aria-label={`${t("desk.remove")} ${p.name}`}>
                  {t("desk.remove")}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
