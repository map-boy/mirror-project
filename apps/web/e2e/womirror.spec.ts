import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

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

  const order = sent.find((s) => s.includes("/api/orders"));
  expect(order).toBeTruthy();
  expect(order).not.toMatch(/bust|waist|hip|shoulder|inseam|"cm"/i);
});

test("a size that is not proven cannot be ordered", async ({ page }) => {
  await enter(page);
  await measure(page, BODY);
  await page.goto("/#/shop/wrap-dress");
  await page.getByRole("radio", { name: "XS" }).check();
  await expect(page.getByText("Does not fit")).toBeVisible();
  await expect(page.getByRole("button", { name: "Order size XS" })).toBeDisabled();
  await page.goto("/#/shop/wide-trousers");
  await expect(page.getByText("The shop did not give this size")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Order size/ })).toBeDisabled();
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
  page.on("request", (r) => void (r.method() !== "GET" && uploads.push(r.url())));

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
  const bytes = await page
    .locator("video.look")
    .evaluate(async (v: HTMLVideoElement) => (await (await fetch(v.src)).blob()).size);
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
  for (const hash of ["#/shop", "#/shop/wrap-dress"]) {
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
