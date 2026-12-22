import { PHOTO_MAX_BYTES } from "@womirror/contracts";

const MAX_SIDE = 900;

/**
 * Makes a phone photo small enough for buyers on slow internet. Drawing it again also removes
 * hidden data, such as the place where the photo was taken.
 */
export async function smallPhoto(file: Blob): Promise<Blob> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  for (const quality of [0.82, 0.65, 0.45]) {
    const blob = await new Promise<Blob | null>((done) =>
      canvas.toBlob(done, "image/jpeg", quality),
    );
    if (blob && blob.size <= PHOTO_MAX_BYTES) return blob;
  }
  throw new Error("The photo stays too large");
}
