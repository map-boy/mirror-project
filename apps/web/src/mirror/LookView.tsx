import { useText } from "../shared/i18n";

export function LookView({ look }: { look: { file: File; url: string } }) {
  const t = useText();
  return look.file.type.startsWith("image/") ? (
    <img className="look" src={look.url} alt={t("mirror.look")} />
  ) : (
    <video
      className="look"
      src={look.url}
      controls
      loop
      autoPlay
      muted
      playsInline
      aria-label={t("mirror.look")}
    />
  );
}
