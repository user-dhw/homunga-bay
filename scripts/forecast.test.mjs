import { test } from "node:test";
import assert from "node:assert/strict";
import { forecast } from "./forecast.mjs";

const trip = {
  days: [{ date: "2026-12-24" }, { date: "2026-12-25" }],
  offset: "+13:00",
  metservice: { offshore: { lat: -37.4, lon: 175.96 } },
};
const now = Date.parse("2026-12-20T05:00:00Z");
const start = Date.parse("2026-12-23T21:00:00Z");
const sample = () => ({
  dimensions: {
    time: {
      data: Array.from({ length: 6 }, (_, i) =>
        new Date(start + i * 21600000).toISOString(),
      ),
    },
  },
  variables: {
    "air.temperature.at-2m": {
      units: "degreeK",
      data: [291, 294, 290, 289, 292, 295],
    },
    "wave.height": {
      units: "m",
      data: [0.53, 0.55, 0, 0, 0.66, 0.82],
      noData: [0, 0, 0, 0, 0, 0],
    },
    "wind.speed.gust.at-10m": { units: "m/s", data: [4, 5, 6, 7, 8, 9] },
  },
});
const run = (request, when = now) =>
  forecast(trip, "test", "approved attribution", request, when);
test("NZDT dates, hours, unit conversions and source", async () => {
  const result = await run(async (url, opt) => {
    assert.equal(url, "https://forecast-v2.metoceanapi.com/point/time");
    assert.equal(opt.headers["x-api-key"], "test");
    assert.deepEqual(JSON.parse(opt.body).time, {
      from: new Date(start).toISOString(),
      interval: "6h",
      repeat: 6,
    });
    return Response.json(sample());
  });
  assert.deepEqual(result.forecasts["2026-12-24"][0], {
    hour: "10:00",
    tempC: 18,
    waveM: 0.5,
    gustKmh: 14,
  });
  assert.deepEqual(result.forecasts["2026-12-25"][1], {
    hour: "16:00",
    tempC: 22,
    waveM: 0.8,
    gustKmh: 32,
  });
  assert.equal(result.credit, "approved attribution");
  assert.equal(Date.parse(result.fetchedAt), now);
});
test("never publish incomplete, mistimed or invalid readings", async () => {
  for (const mutate of [
    (d) => (d.variables["wave.height"].noData[0] = 1),
    (d) => (d.variables["wave.height"].data[1] = null),
    (d) => (d.variables["wave.height"].units = "ft"),
    (d) => d.dimensions.time.data.pop(),
    (d) => (d.variables["air.temperature.at-2m"].data[4] = 0),
  ]) {
    const payload = sample();
    mutate(payload);
    await assert.rejects(run(async () => Response.json(payload)));
  }
  await assert.rejects(
    run(async () => new Response("", { status: 403 })),
    /HTTP 403/,
  );
  await assert.rejects(
    forecast(trip, "", "", () => assert.fail(), now),
    /Missing API key/,
  );
});
test("no requests beyond the forecast window", async () => {
  for (const date of ["2026-12-10", "2026-12-26"])
    assert.equal(await run(() => assert.fail(), Date.parse(date)), null);
});
