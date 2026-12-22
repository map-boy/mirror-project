import { useText } from "../shared/i18n";
import { STYLES, type Style } from "./styles";

interface Props {
  value: Style;
  disabled: boolean;
  onChange(style: Style): void;
}

export function StylePicker({ value, disabled, onChange }: Props) {
  const t = useText();
  return (
    <fieldset className="styles" disabled={disabled}>
      <legend className="visually-hidden">{t("mirror.style")}</legend>
      {STYLES.map((style) => (
        <label key={style}>
          <input
            type="radio"
            name="style"
            className="visually-hidden"
            checked={value === style}
            onChange={() => onChange(style)}
          />
          <span>{t(`style.${style}`)}</span>
        </label>
      ))}
    </fieldset>
  );
}
