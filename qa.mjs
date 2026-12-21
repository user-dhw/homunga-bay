import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import assert from "node:assert";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ timezoneId: "America/Los_Angeles" });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("requestfailed", (r) => console.log(r.url(), r.failure()));
p.on("console", (m) => console.log(m.text().slice(0, 120)));
await p.goto(process.argv[2] || "http://localhost:4173/homunga-bay/");
await p.waitForSelector("h1");
await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
for (const width of [375, 390, 430, 768, 1440]) {
  await p.setViewportSize({ width, height: 850 });
  const actual = await p.evaluate(() => document.documentElement.scrollWidth);
  assert.equal(actual, width);
  console.log(width, "no overflow");
  if (width === 375) await p.screenshot({ path: "/tmp/mobile.jpg" });
}
const park = "Homunga Bay Track carpark";
const mapLinks = await p
  .locator('a[href^="https://www.google.com/maps/"]')
  .evaluateAll((links) => links.map((a) => a.href));
assert.equal(mapLinks.length, 3);
for (const href of mapLinks) {
  const url = new URL(href);
  assert.equal(url.pathname, "/maps/dir/");
  assert.equal(url.searchParams.get("destination"), park);
  assert.equal(
    url.searchParams.get("destination_place_id"),
    "ChIJZeJ-C76NbW0RMUco48YqYkE",
  );
  assert.equal(url.searchParams.get("travelmode"), "driving");
  assert.equal(url.searchParams.get("dir_action"), "navigate");
}
const mapPreview = new URL(await p.locator("#s1 iframe").getAttribute("src"));
assert.equal(mapPreview.searchParams.get("q"), park);
assert.equal(
  await p.locator("#s3 .event").nth(1).locator("a").innerText(),
  park,
);
const summary = p.locator(".forecast");
const first = await summary.innerText();
assert.match(first, /MetService · 12\/25/);
assert.match(first, /NZDT/);
assert.match(first, /Waihī Beach/);
const links = await p
  .locator(".sources a")
  .evaluateAll((nodes) => nodes.map((n) => n.href));
assert.equal(links.length, 3);
assert(
  links.every((url) => new URL(url).origin === "https://www.metservice.com"),
);
assert(links.some((url) => url.endsWith("/surf/locations/waihi-beach")));
const widget = p.locator("#widget-iframe");
assert.match(
  await widget.getAttribute("src"),
  /^https:\/\/services\.metservice\.com\/weather-widget\/widget.*loc=thames/,
);
assert.equal(await p.locator(".tabs").count(), 0);
assert.doesNotMatch(
  await p.locator("body").innerText(),
  /12月24日|备选|暂定|推荐|13:35|14\s*人|09:30|19:00–19:30/,
);
assert.match(
  await p.locator(".meta").innerText(),
  /2026\.12\.25 · FRIDAY · 09:00 出发/,
);
assert.match(await p.locator("#s2").innerText(), /12:30–14:30/);
assert.deepEqual(await p.locator("#s3 time").allTextContents(), [
  "09:00",
  "10:30",
  "10:45",
  "11:30–11:45",
  "11:45–12:30",
  "12:30–14:30",
  "14:32",
  "14:35",
  "14:45",
  "16:00",
  "16:15",
  "17:45–18:00",
]);
assert.match(
  await p.locator("main section").first().innerText(),
  /车程约 1 小时 30 分钟/,
);
assert.match(await p.locator("#s3").innerText(), /2 小时 45 分钟/);
assert.match(await p.locator("#s5").innerText(), /每家自带食物，轻便/);
if (first.includes("手动整理")) {
  assert.match(first, /15–26°C/);
  assert.match(first, /阵风约 6 km\/h/);
  assert.match(first, /2026-12-21 09:12/);
}
const downloading = p.waitForEvent("download");
await p.getByText("添加到日历").click();
const file = await downloading;
assert.equal(file.suggestedFilename(), "2026-12-25.ics");
const calendar = await readFile(await file.path(), "utf8");
assert(calendar.includes("LOCATION:" + park));
assert.match(calendar, /DTSTART:20261224T200000Z/);
assert.match(calendar, /DTEND:20261225T050000Z/);
assert.match(calendar, /10:30 停车集合 · 14:32 低潮/);
await p.locator("details label").first().click();
await p.context().setOffline(true);
await p.reload({ waitUntil: "domcontentloaded", timeout: 8000 });
await p.waitForSelector("h1", { timeout: 5000 });
assert(await p.locator("details input").first().isChecked());
assert.equal(await summary.innerText(), first);
assert.equal(await widget.count(), 0);
assert.match(await p.locator(".official").innerText(), /当前离线/);
await p.clock.setFixedTime(new Date("2026-12-23T08:00:00Z"));
if (first.includes("手动整理"))
  await summary.getByText(/可能已过期/).waitFor({ timeout: 3000 });
await p.clock.setFixedTime(new Date("2026-12-24T09:00:00+13:00"));
await p.waitForFunction(
  () =>
    Array.from(
      document.querySelectorAll(".count strong"),
      (e) => e.innerText,
    ).join(",") === "1,0,0",
  null,
  { timeout: 3000 },
);
await p.clock.setFixedTime(new Date("2026-12-25T00:01:00+13:00"));
await p.getByText("今天出发").waitFor({ timeout: 3000 });
await p.clock.setFixedTime(new Date("2026-12-26T00:01:00+13:00"));
await p.getByText("本次旅程已结束").waitFor({ timeout: 3000 });
await summary.getByText(/历史预报/).waitFor({ timeout: 3000 });
assert.deepEqual(errors, []);
console.log("offline, dates and forecast status ok");
await b.close();
