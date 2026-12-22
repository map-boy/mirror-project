import { createHash, randomBytes } from "node:crypto";

/** 256 random bits: nobody can guess it. We store only the hash, so a stolen database opens no desk. */
export const newShopKey = () => `wm_${randomBytes(32).toString("base64url")}`;

export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");
