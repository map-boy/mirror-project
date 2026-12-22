import { describe, expect, it } from "vitest";
import { fromBase64Url, lock, toBase64Url, unlock } from "./lock";

const photo = new Blob([new Uint8Array([1, 2, 3, 250])], { type: "image/jpeg" });

describe("lock", () => {
  it("opens with the right key and gives back the same picture", async () => {
    const { bytes, key } = await lock(photo);
    const file = await unlock(bytes, key);
    expect(file.type).toBe("image/jpeg");
    expect(file.name).toMatch(/\.jpg$/);
    expect(new Uint8Array(await file.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3, 250]));
  });

  it("uses a new key each time, and the locked bytes do not contain the picture", async () => {
    const [a, b] = [await lock(photo), await lock(photo)];
    expect(a.key).not.toBe(b.key);
    expect(Buffer.from(a.bytes).includes(Buffer.from([1, 2, 3, 250]))).toBe(false);
  });

  it("does not open with another key, or after somebody changed it", async () => {
    const [a, b] = [await lock(photo), await lock(photo)];
    await expect(unlock(a.bytes, b.key)).rejects.toThrow();
    a.bytes[20] = (a.bytes[20] ?? 0) ^ 1;
    await expect(unlock(a.bytes, a.key)).rejects.toThrow();
  });

  it("refuses files that are not looks", async () =>
    expect(lock(new Blob(["x"], { type: "text/html" }))).rejects.toThrow());

  it("writes keys that are safe in an address", () => {
    const bytes = new Uint8Array([251, 255, 254, 0]);
    expect(toBase64Url(bytes)).not.toMatch(/[+/=]/);
    expect(fromBase64Url(toBase64Url(bytes))).toEqual(bytes);
  });
});
