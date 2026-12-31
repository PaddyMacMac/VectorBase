import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { preview } from "vite";

const pages = JSON.parse(readFileSync("src/navigation/pages.json", "utf8"));
const widths = [
  320, 360, 375, 390, 414, 430, 540, 640, 720, 721, 744, 768, 810, 820, 830,
  834, 970, 1024, 1025, 1100, 1151, 1280, 1366, 1440, 1600, 1920,
];
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
async function checkBrand(page, includeIco = true) {
  const images = await page.evaluate(async (checkIco) => {
    const marks = [...document.querySelectorAll(".brand img,.foot-brand img")];
    const icons = [
      ...document.querySelectorAll(
        'link[rel="icon"],link[rel="apple-touch-icon"]',
      ),
    ]
      .filter((link) => checkIco || !link.href.endsWith(".ico"))
      .map((link) => {
        const img = new Image();
        img.src = link.href;
        return img;
      });
    return Promise.all(
      [...marks, ...icons].map(async (image, index) => {
        try {
          await image.decode();
        } catch {
          const source = image.src.startsWith("data:")
            ? "inline asset"
            : new URL(image.src).pathname;
          throw new Error(`Brand asset ${index} could not decode (${source}).`);
        }
        return image.naturalWidth;
      }),
    );
  }, includeIco);
  assert.deepEqual(
    images,
    includeIco ? [64, 64, 48, 64, 32, 180] : [64, 64, 64, 32, 180],
  );
}
const errors = [];
try {
  const page = await browser.newPage({
    offline: true,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(5500);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.url().startsWith("http")) errors.push(r.url());
  });
  await page.addInitScript(() => {
    const draw = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      (this.canvas.labels ??= new Set()).add(text);
      return draw.call(this, text, ...args);
    };
  });
  await page.goto(pathToFileURL(resolve("demo/index.html")).href);
  await page.waitForSelector(".landing");
  await page.evaluate(() => document.fonts.ready);
  await checkBrand(page);
  const offsets = new Map();
  for (const { slug, title, description } of pages) {
    await page.evaluate((s) => (location.hash = s), slug);
    await page.waitForFunction((t) => document.title === t, title);
    assert.equal(
      await page.locator('meta[name="description"]').getAttribute("content"),
      description,
    );
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      const layout = await page.evaluate(async () => {
        await new Promise((done) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => requestAnimationFrame(done)),
          ),
        );
        const heads = [...document.querySelectorAll("h1")].filter(
          (e) => e.offsetWidth,
        );
        const h = heads[0],
          hero = h.closest(".hero-frame"),
          c = hero.querySelector("canvas");
        return {
          count: heads.length,
          canvas: Boolean(c),
          offset:
            h.getBoundingClientRect().top - hero.getBoundingClientRect().top,
          icon:
            h.querySelector(".page-title > svg")?.classList[1] ||
            h.querySelector("svg")?.classList[1],
          overflow:
            document.documentElement.scrollWidth > innerWidth + 1 ||
            h.scrollWidth > h.clientWidth + 1,
          labels: c ? [...(c.labels ?? [])].sort() : [],
        };
      });
      const id = slug + " at " + width;
      assert.equal(layout.count, 1, id);
      assert.ok(layout.icon, id);
      assert.equal(layout.overflow, false, id);
      const hasCanvas = slug === "catalogue" || slug === "home";
      assert.equal(layout.canvas, hasCanvas, id);
      assert.deepEqual(
        layout.labels,
        hasCanvas
          ? ["AI", "Agents", "LLMs", "MCP", "RAG", "Search", "Workflows"]
          : [],
        id,
      );
      const offsetKey = (hasCanvas ? "art" : "workspace") + ":" + width;
      if (!offsets.has(offsetKey)) offsets.set(offsetKey, layout.offset);
      assert.ok(
        Math.abs(offsets.get(offsetKey) - layout.offset) < 1,
        id + " heading offset " + layout.offset,
      );
    }
  }
  console.log(pages.length * widths.length, "responsive layouts passed");
  await page.setViewportSize({ width: 390, height: 844 });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  async function navigate(label) {
    await click("Open menu");
    await page.locator("nav").getByText(label, { exact: true }).click();
    await page.waitForFunction(
      (t) => document.title === t,
      pages.find((p) => p.label === label).title,
    );
  }
  const frame = () =>
    page
      .locator(".hero-frame:visible canvas")
      .evaluate((c) => c.toDataURL().slice(-50000));
  await navigate("Home");
  await click("Play animation");
  await page.waitForTimeout(300);
  const first = await frame();
  await page.waitForTimeout(300);
  assert.notEqual(first, await frame(), "motion stopped");
  await click("Pause animation");
  await page.waitForTimeout(120);
  const still = await frame();
  await page.waitForTimeout(160);
  assert.equal(still === (await frame()), true, "pause failed");
  await navigate("Catalogue");
  await click("DIY tools");
  await navigate("AI assistant");
  await click("What can I use to drive nails?");
  await click("Send");
  await page
    .locator(".message.assistant")
    .filter({ hasText: "Hammer" })
    .first()
    .waitFor();
  await navigate("Vector lab");
  await page.locator("[name=xyz]").last().fill("5");
  await click("Run search");
  await page.locator(".match:visible").first().waitFor();
  await navigate("How it works");
  await click("Hammer");
  await navigate("AI Settings");
  await click("Use sample key");
  await click("Test key");
  await page
    .locator("button:enabled")
    .filter({ hasText: "Save securely" })
    .first()
    .waitFor();
  await click("Check connection");
  await page
    .locator(".connection-test")
    .filter({ hasText: "Connected to tutorial" })
    .waitFor();
  await page.goBack();
  await page.waitForSelector(".guide-grid");
  await page.locator(".theme-switch").click();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
  assert.deepEqual(errors, []);
  console.log(
    "Offline navigation, motion, search, chat, lab, guide, settings, history and theme passed",
  );
  const server = await preview({
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  try {
    const origin = server.resolvedUrls.local[0];
    const favicon = await fetch(new URL("/favicon.ico", origin));
    assert.equal(favicon.status, 200);
    assert.match(favicon.headers.get("content-type") ?? "", /image\/x-icon/);
    const live = await browser.newPage({ reducedMotion: "reduce" });
    live.setDefaultTimeout(6500);
    await live.route("**/api/**", (route) =>
      route.fulfill({ status: 503, body: "Offline test" }),
    );
    for (const item of pages) {
      const url = new URL("/#/" + item.slug, origin);
      await live.goto(url.href);
      await live.waitForSelector(".page-title:visible");
      await checkBrand(live, false);
      assert.equal(await live.title(), item.title);
      await live.reload();
      await live.waitForSelector(".page-title:visible");
      assert.equal(await live.title(), item.title);
    }
    await live.locator('a[href="#/catalogue"]:visible').first().click();
    await live.waitForURL("**/#/catalogue");
    await live.goBack();
    await live.waitForURL("**/#/settings");
    console.log("Live fragment navigation and refresh passed");
  } finally {
    await server.close();
  }
} finally {
  await browser.close();
}
