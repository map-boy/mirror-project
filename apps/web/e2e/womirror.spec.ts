import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { stat } from "node:fs/promises";
import jsQR from "jsqr";
import { PNG } from "pngjs";

async function enter(page: Page, path = "/") {
  await page.goto(path);
  await page.getByRole("button", { name: /18 or older/ }).click();
}

async function measure(page: Page, values: Record<string, string>) {
  await page.getByRole("link", { name: "My size" }).click();
  await page.getByText("Enter numbers myself").click();
  for (const [label, value] of Object.entries(values)) {
    await page.getByRole("textbox", { name: label }).fill(value);
  }
  await page.getByRole("button", { name: "Save my size" }).click();
}
const BODY = {
  Bust: "90",
  Waist: "72",
  Hips: "98",
  "Shoulder to shoulder": "38",
  "Inside leg": "76",
};

test("measure, find what fits, order it", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) => void sent.push(r.url() + (r.postData() ?? "")));
  await enter(page);
  await measure(page, BODY);
  await expect(page.getByText("Saved on this device only.")).toBeVisible();

  await page.getByRole("link", { name: "Shop", exact: true }).click();
  await page.getByRole("link", { name: /Wrap dress.*Fits you · M/ }).click();
  await page.getByRole("button", { name: "Order size M" }).click();
  await page.getByLabel("Your name").fill("Test Buyer");
  await page.getByLabel(/^Phone/).fill("078 812 3456");
  await page.getByLabel(/^District/).fill("Gasabo, Remera, near the stadium");
  await page.getByRole("button", { name: "Send order" }).click();
  await expect(page.getByText("Order received")).toBeVisible();
  await page.getByRole("link", { name: "My orders" }).click();
  await expect(page.getByRole("heading", { name: "Wrap dress · M" })).toBeVisible();
  await expect(page.getByText("Received", { exact: true })).toBeVisible();

  const order = sent.find((s) => s.includes("/api/orders"));
  expect(order).toBeTruthy();
  expect(order).not.toMatch(/bust|waist|hip|shoulder|inseam|"cm"/i);
});

test("a size that does not fit has no button, and a size that is not proven can only be tried on", async ({
  page,
}) => {
  await enter(page);
  await measure(page, BODY);
  await page.goto("/#/shop/wrap-dress");
  await page.getByRole("radio", { name: "XS" }).check();
  await expect(page.locator(".result .verdict")).toContainText("Does not fit");
  await expect(page.getByRole("button", { name: /^(Order|Try) size/ })).toHaveCount(0);
  await page.goto("/#/shop/wide-trousers");
  await expect(page.getByText("The shop did not give this size")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Order size/ })).toHaveCount(0);
  await page.getByRole("button", { name: /^Try size . in the shop/ }).click();
  await page.getByLabel("Your name").fill("Test Visitor");
  await page.getByLabel(/^Phone/).fill("0781234599");
  await expect(page.getByLabel(/^District/)).toHaveCount(0);
  await page.getByRole("button", { name: "Send order" }).click();
  await expect(page.getByText("Order received")).toBeVisible();
});

test("impossible numbers are refused", async ({ page }) => {
  await enter(page);
  await measure(page, { Bust: "900" });
  await expect(page.getByText("Enter a number from 60 to 180 cm.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Bust" })).toBeFocused();
});

test("photo and video work and stay on the device", async ({ page }) => {
  await enter(page);
  await page.getByRole("button", { name: "Open the mirror" }).click();
  await page.getByLabel("3 second timer").uncheck();
  await page.waitForFunction(() => (document.querySelector("video")?.videoWidth ?? 0) > 0);
  const uploads: string[] = [];
  page.on("request", (r) => {
    // Counting sends one word and nothing else.
    const counting = r.url().endsWith("/api/events") && /^{"name":"\w+"}$/.test(r.postData() ?? "");
    if (r.method() !== "GET" && !counting) uploads.push(r.url());
  });

  await page.getByRole("button", { name: "Take photo" }).click();
  await expect(page.getByRole("img", { name: "Your look" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Save" })).toHaveAttribute("download", /\.jpg$/);
  await page.getByRole("button", { name: "Delete" }).click();

  await page.getByRole("button", { name: "Record video" }).click();
  await expect(page.getByText("1 / 15")).toBeVisible();
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("link", { name: "Save" })).toHaveAttribute(
    "download",
    /\.(mp4|webm)$/,
  );
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Save" }).click();
  const bytes = (await stat(await (await download).path())).size;
  expect(bytes).toBeGreaterThan(1000);
  expect(uploads).toEqual([]);
});

test("a shop mirror forgets the visitor", async ({ page }) => {
  await page.clock.install();
  await enter(page, "/?kiosk=1");
  await measure(page, BODY);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  await page.clock.runFor(91_000);
  await expect(page.getByRole("button", { name: /18 or older/ })).toBeVisible();
  await page.getByRole("button", { name: /18 or older/ }).click();
  await page.getByRole("link", { name: "My size" }).click();
  await expect(page.getByRole("button", { name: "Scan my body" })).toBeVisible();
  await expect(page.getByText("Your measurements", { exact: true })).toBeHidden();
});

test("works in Kinyarwanda", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Language").selectOption("rw");
  await expect(page.locator("html")).toHaveAttribute("lang", "rw");
  await expect(page.getByRole("button", { name: /Mfite imyaka 18/ })).toBeVisible();
});

test("no accessibility errors on the main screens", async ({ page }) => {
  const scan = async () => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  };
  await page.goto("/");
  await scan();
  await page.getByRole("button", { name: /18 or older/ }).click();
  await scan();
  await measure(page, BODY);
  await scan();
  for (const hash of ["#/shop", "#/shop/wrap-dress", "#/orders", "#/size/broken", "#/desk"]) {
    await page.goto(`/${hash}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await scan();
  }
});

test("the body scanner runs on the device and does not measure an empty room", async ({ page }) => {
  await enter(page);
  await page.getByRole("link", { name: "My size" }).click();
  await page.getByRole("button", { name: "Scan my body" }).click();
  await expect(page.getByText("Enter a number from 130 to 210 cm.")).toBeVisible();
  await page.getByRole("textbox", { name: "Your height" }).fill("165");
  const outside: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/api/events")) return;
    if (!/^(http:\/\/localhost|blob:|data:)/.test(r.url()) || r.method() !== "GET")
      outside.push(r.url());
  });
  await page.getByRole("button", { name: "Scan my body" }).click();
  await expect(page.getByText("Step back until I see you from head to feet.")).toBeVisible({
    timeout: 20_000,
  });
  expect(outside).toEqual([]);
});

/** Draws the outline that the vision service would send for a woman 165 cm tall. */
function fakePerson(view: "front" | "side") {
  const [W, HT, scale] = [480, 640, 3.4];
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = HT;
  const ctx = canvas.getContext("2d")!;
  const ankle = 610;
  const y = (share: number) => ankle - share * 165 * scale;
  const [eye, shoulder, hip] = [y(0.897), y(0.779), y(0.491)];
  const cm =
    view === "front" ? { bust: 31, waist: 25, hip: 35 } : { bust: 25, waist: 19.5, hip: 26 };
  ctx.fillRect(0, 0, W, HT); // solid black, like the real service
  ctx.fillStyle = "#fff";
  const bar = (top: number, bottom: number, wide: number, x = W / 2) =>
    ctx.fillRect(x - (wide * scale) / 2, top, wide * scale, bottom - top);
  const at = (level: number) => shoulder + (hip - shoulder) * level;
  bar(eye - 30, shoulder, 14);
  bar(shoulder, at(0.45), cm.bust);
  bar(at(0.45), at(0.88), cm.waist);
  bar(at(0.88), at(1.2), cm.hip);
  if (view === "front") {
    bar(at(1.2), ankle + 8, 13, W / 2 - 11 * scale);
    bar(at(1.2), ankle + 8, 13, W / 2 + 11 * scale);
  } else bar(at(1.2), ankle + 8, 15);
  const joints = Array.from({ length: 17 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }));
  const put = (a: number, gap: number, py: number) =>
    [a, a + 1].forEach((i, n) => {
      joints[i] = { x: (W / 2 + (n ? -gap : gap)) / W, y: py / HT, visibility: 0.95 };
    });
  const front = view === "front";
  put(1, 8, eye);
  put(5, front ? 17 * scale : 4, shoulder);
  put(7, front ? 100 : 4, at(0.5));
  put(9, front ? 140 : 4, at(1));
  put(11, front ? 28 : 3, hip);
  put(13, front ? 33 : 3, (hip + ankle) / 2);
  put(15, front ? 37 : 3, ankle);
  return { person: { joints, mask: canvas.toDataURL("image/png").split(",")[1] } };
}

test("a full scan with the vision service: consent, front, side, sizes", async ({ page }) => {
  await page.goto("/");
  const front = await page.evaluate(fakePerson, "front" as const);
  const side = await page.evaluate(fakePerson, "side" as const);
  let turned = false;
  let sent = 0;
  await page.route("**/vision-api/health", (r) => r.fulfill({ json: { ok: true } }));
  await page.route("**/vision-api/read", (r) => {
    expect(r.request().headers()["content-type"]).toBe("image/jpeg");
    sent += r.request().postDataBuffer()?.length ?? 0;
    return r.fulfill({ json: turned ? side : front });
  });
  await enter(page, "/");
  await page.getByRole("link", { name: "My size" }).click();
  await page.getByRole("textbox", { name: "Your height" }).fill("165");
  const start = page.getByRole("button", { name: "Scan my body" });
  await expect(page.getByRole("checkbox", { name: /I agree/ })).not.toBeChecked();
  await expect(start).toBeDisabled();
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await start.click();
  await expect(page.getByText(/Turn to your side|now turn to your side/)).toBeVisible();
  turned = true;
  await expect(page.getByText("Your measurements", { exact: true })).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.locator("dl > div").filter({ hasText: "Bust" })).toContainText(/88(\.5)? cm/);
  expect(sent).toBeLessThan(3_000_000);
  await page.goto("/#/shop/wrap-dress");
  await expect(page.locator(".result .verdict")).toBeVisible();
});

test("the consent text says when pictures leave Rwanda", async ({ page }) => {
  await page.route("**/vision-api/health", (r) => r.fulfill({ json: { ok: true, abroad: true } }));
  await enter(page, "/");
  await page.getByRole("link", { name: "My size" }).click();
  await page.getByRole("textbox", { name: "Your height" }).fill("165");
  const agree = page.getByRole("checkbox", { name: /outside Rwanda \(Hugging Face\)/ });
  await expect(agree).not.toBeChecked();
  await expect(page.getByRole("button", { name: "Scan my body" })).toBeDisabled();
  await agree.check();
  await expect(page.getByRole("button", { name: "Scan my body" })).toBeEnabled();
});

const seconds = (page: Page) =>
  page.locator("video.look").evaluate(async (v: HTMLVideoElement) => {
    // Browsers do not write the length in a recorded file. Jumping to the end reveals it.
    if (!Number.isFinite(v.duration)) {
      v.currentTime = 1e6;
      await new Promise((r) => v.addEventListener("durationchange", r, { once: true }));
    }
    return v.duration;
  });

test("one video with two outfits, and the time to change is not in it", async ({ page }) => {
  await enter(page);
  await page.getByRole("button", { name: "Open the mirror" }).click();
  await page.getByLabel("3 second timer").uncheck();
  await page.getByRole("radio", { name: "Imigongo" }).check({ force: true });
  await expect(page.locator(".imigongo")).toBeVisible();
  await page.waitForFunction(() => (document.querySelector("video")?.videoWidth ?? 0) > 0);
  await page.getByRole("button", { name: "Record video" }).click();
  await expect(page.getByText("2 / 15")).toBeVisible();
  await page.getByRole("button", { name: "Change outfit" }).click();
  await expect(page.getByText("Nothing is recorded now.")).toBeVisible();
  await expect(page.locator(".reflection")).toBeHidden();
  await page.waitForTimeout(3000);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("4 / 15")).toBeVisible();
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.locator("video.look")).toBeVisible();
  const length = await seconds(page);
  expect(length).toBeGreaterThan(3);
  expect(length).toBeLessThan(6.5); // the 6 seconds of changing and counting down are left out
});

test("the mirror opens by itself when she comes back", async ({ page }) => {
  await enter(page);
  await page.getByRole("button", { name: "Open the mirror" }).click();
  await expect(page.getByRole("button", { name: "Take photo" })).toBeVisible();
  await page.getByRole("link", { name: "Shop", exact: true }).click();
  await page.getByRole("link", { name: "Mirror" }).click();
  await expect(page.getByRole("button", { name: "Take photo" })).toBeVisible();
});

test("from the shop mirror to her phone: only she can open it", async ({ page, browser }) => {
  const locked: Buffer[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/api/handoffs")) locked.push(r.postDataBuffer() ?? Buffer.alloc(0));
  });
  await enter(page, "/?kiosk=1");
  await page.getByRole("button", { name: "Open the mirror" }).click();
  await page.getByLabel("3 second timer").uncheck();
  await page.waitForFunction(() => (document.querySelector("video")?.videoWidth ?? 0) > 0);
  await page.getByRole("button", { name: "Take photo" }).click();
  await expect(page.getByRole("link", { name: "Save" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Share" })).toHaveCount(0);
  await page.getByRole("button", { name: "Send to my phone" }).click();
  const code = page.getByRole("img", { name: /Scan this/ });
  await expect(code).toBeVisible();
  const link = await readQr(page);
  expect(link).toMatch(/^http:\/\/localhost:4173\/#\/take\/[0-9a-f-]{36}\/[\w-]{43}$/);
  expect(locked).toHaveLength(1);
  // The locked package is not a picture any more, and the key was never sent.
  expect(locked[0]!.subarray(0, 2).equals(Buffer.from([0xff, 0xd8]))).toBe(false);
  expect(locked[0]!.includes(Buffer.from(link.split("/").at(-1)!))).toBe(false);

  const phone = await browser.newPage();
  await enter(phone, link);
  await expect(phone.getByRole("img", { name: "Your look" })).toBeVisible();
  await expect(phone.getByRole("link", { name: "Save" })).toHaveAttribute("download", /\.jpg$/);
  const width = await phone.locator("img.look").evaluate((i: HTMLImageElement) => i.naturalWidth);
  expect(width).toBeGreaterThan(100);

  const other = await browser.newPage();
  await enter(other, link);
  await expect(other.getByText(/not here any more/)).toBeVisible();
});

test("the shop's tape measurements go to her phone inside the code, not over the server", async ({
  page,
  browser,
}) => {
  await enter(page, "/?kiosk=1");
  const sent: string[] = [];
  page.on("request", (r) => void sent.push(r.url() + (r.postData() ?? "")));
  await page.getByRole("link", { name: "My size" }).click();
  await page.getByText("Enter numbers myself").click();
  for (const [label, value] of Object.entries(BODY))
    await page.getByRole("textbox", { name: label }).fill(value);
  await page.getByLabel(/Shop staff measured me/).check();
  await page.getByRole("button", { name: "Save my size" }).click();
  await page.getByRole("button", { name: "Send my measurements to my phone" }).click();
  await expect(page.getByRole("img", { name: /Scan this/ })).toBeVisible();
  const link = await readQr(page);
  expect(sent.join()).not.toMatch(/shop_tape|"bust"/);

  const phone = await browser.newPage();
  await enter(phone, link);
  await phone.getByRole("button", { name: "Save on this phone" }).click();
  await expect(phone.getByText("Saved on this device only.")).toBeVisible();
  expect(phone.url()).not.toContain("size");
  const saved = await phone.evaluate(() => localStorage.getItem("womirror.body"));
  expect(JSON.parse(saved!)).toMatchObject({ source: "shop_tape", cm: { bust: 90 } });
});

test("a shop adds a garment, a woman orders it, it does not fit, and the garment is paused", async ({
  page,
  browser,
}) => {
  const shop = await browser.newPage();
  await shop.goto("/#/desk");
  await shop.getByLabel("Your shop key").fill("wrong");
  await shop.getByRole("button", { name: "Open" }).click();
  await expect(shop.getByText("This key does not open any shop.")).toBeVisible();
  await shop.getByLabel("Your shop key").fill("demo-c-key");
  await shop.getByRole("button", { name: "Open" }).click();
  await expect(shop.getByRole("heading", { name: "Demo Shop C" })).toBeVisible();

  await shop.getByRole("button", { name: "Clothes" }).click();
  await shop.getByRole("button", { name: "Add a garment" }).click();
  await shop.getByLabel("Name").fill("Kitenge skirt");
  await shop.getByLabel("Price in RWF").fill("17500");
  await shop.getByLabel("Type").selectOption("skirt");
  for (const size of ["S", "L"])
    await shop
      .getByRole("group", { name: `Size ${size}` })
      .getByRole("button", { name: "Remove this size" })
      .click();
  await shop.getByLabel(/^Waist, across/).fill("74"); // the full way round, typed by mistake
  await shop.getByRole("button", { name: "Save" }).click();
  await expect(shop.getByText("Fix the marked boxes.")).toBeVisible();
  await expect(shop.getByText("Measure this too")).toBeVisible();
  await shop.getByLabel(/^Waist, across/).fill("37");
  await expect(shop.getByText("= 74 cm all the way round")).toBeVisible();
  await shop.getByLabel(/^Hips, across/).fill("53");
  await shop.getByLabel("Photo").setInputFiles({
    name: "skirt.png",
    mimeType: "image/png",
    buffer: await shop.locator("h1").screenshot(),
  });
  await shop.getByRole("button", { name: "Save" }).click();
  await expect(shop.getByText("Saved", { exact: true })).toBeVisible();
  const photo = shop.getByRole("img", { name: "Photo of Kitenge skirt" });
  await expect(photo).toBeVisible();
  expect(await photo.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(10);

  await enter(page);
  await measure(page, BODY);
  await page.getByRole("link", { name: "Shop", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Shop" })
    .selectOption({ label: "Demo Shop C, Kicukiro" });
  await page.getByRole("link", { name: /Kitenge skirt.*Fits you · M/ }).click();
  await page.getByRole("button", { name: "Order size M" }).click();
  await page.getByLabel("Your name").fill("Test Buyer");
  await page.getByLabel(/^Phone/).fill("0781234511");
  await page.getByLabel(/^District/).fill("Kicukiro, near the market");
  await page.getByRole("button", { name: "Send order" }).click();
  await expect(page.getByText("Order received")).toBeVisible();

  await shop.getByRole("button", { name: "Orders" }).click();
  await shop.getByRole("button", { name: "Refresh" }).click();
  await expect(shop.getByText("Test Buyer, Kicukiro, near the market")).toBeVisible();
  for (const step of ["Confirmed", "On the way", "Delivered"])
    await shop.getByRole("button", { name: step }).click();

  await page.getByRole("link", { name: "My orders" }).click();
  await expect(page.getByText("Did size M fit you?")).toBeVisible();
  await page.getByRole("button", { name: "Too small" }).click();
  await expect(page.getByText(/makes the next answer more true/)).toBeVisible();

  await shop.getByRole("button", { name: "Refresh" }).click();
  await expect(shop.getByText("The buyer said: Too small")).toBeVisible();
  await shop.getByRole("button", { name: "Clothes" }).click();
  await expect(shop.getByText(/^Paused: a buyer said/)).toBeVisible();

  await page.goto("/#/shop");
  await page.reload();
  await page.getByRole("link", { name: /Kitenge skirt.*Not proven/ }).click();
  await expect(page.getByText(/A buyer told us/)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Order size/ })).toHaveCount(0);
});

/** Reads the QR code from a screenshot, the way a phone camera would. */
async function readQr(page: Page): Promise<string> {
  const picture = await page.locator("svg.qr").screenshot({ scale: "css" });
  const { data, width, height } = PNG.sync.read(picture);
  const found = jsQR(new Uint8ClampedArray(data), width, height);
  if (!found) throw new Error("A phone could not read this code");
  return found.data;
}
