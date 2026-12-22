import { count } from "../shared/events";
import { useText } from "../shared/i18n";

interface Props {
  look: { file: File; url: string };
  /** Words and link that go with the picture. */
  text: string;
}

/** Share and Save, on her own phone. */
export function LookActions({ look, text }: Props) {
  const t = useText();
  const data = { files: [look.file], text };
  const canShare = navigator.canShare?.({ files: data.files }) ?? false;
  const share = async () => {
    try {
      await navigator.share(data);
      count("look_shared");
    } catch {
      // She closed the share sheet. Nothing to do.
    }
  };
  return (
    <>
      {canShare && (
        <button className="primary" onClick={() => void share()}>
          {t("mirror.share")}
        </button>
      )}
      <a className="button" href={look.url} download={look.file.name}>
        {t("mirror.save")}
      </a>
    </>
  );
}
