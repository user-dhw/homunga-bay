import { chromium } from "playwright";
import assert from "node:assert";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage();
p.on("pageerror", console.error);
p.on("requestfailed", (r) => console.log(r.url(), r.failure()));
p.on("console", (m) => console.log(m.text().slice(0, 120)));
await p.goto(process.argv[2] || "http://localhost:4173/homunga-bay/");
await p.waitForSelector("h1");
await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
for (const width of [375, 390, 430, 768, 1440]) {
  await p.setViewportSize({ width, height: 850 });
  console.log(
    width,
    await p.evaluate(() => document.documentElement.scrollWidth),
  );
  if (width === 375) await p.screenshot({ path: "/tmp/mobile.jpg" });
}
await p.locator(".tabs button").nth(1).click();
assert.match(await p.locator("#s3").innerText(), /14:32/);
console.log(await p.locator(".count").innerText());
await p.locator("details label").first().click();
console.log(
  await p.evaluate(async () => [
    navigator.serviceWorker.controller?.scriptURL,
    (await (await caches.open((await caches.keys())[0])).keys()).map(
      (x) => x.url,
    ),
    getComputedStyle(document.querySelector("#s0")).backgroundImage,
  ]),
);
await p.context().setOffline(true);
await p.reload({ waitUntil: "domcontentloaded", timeout: 8000 });
await p.waitForSelector("h1", { timeout: 5000 });
assert(await p.locator("details input").first().isChecked());
console.log("offline ok");
await b.close();
