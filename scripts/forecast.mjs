// Optional build-time integration. Only Actions with a public-display licence
// and an explicit opt-in should request billable forecast units.
import { appendFile, readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const endpoint = "https://forecast-v2.metoceanapi.com/point/time";
const variables = [
  "air.temperature.at-2m",
  "wave.height",
  "wind.speed.gust.at-10m",
];
const hours = ["10:00", "16:00"];
const hourMs = 3600000;

function readValue(field, index, units) {
  const value = field?.data?.[index];
  if (
    !Number.isFinite(value) ||
    field.noData?.[index] ||
    !Object.hasOwn(units, field.units)
  ) {
    throw new Error("Missing sample or unexpected MetOcean unit");
  }
  return units[field.units](value);
}

export async function forecast(
  trip,
  key,
  credit,
  request = fetch,
  now = Date.now(),
) {
  const dates = trip.days.map((day) => day.date).sort();
  const times = dates.flatMap((date) =>
    hours.map((hour) => Date.parse(date + "T" + hour + ":00" + trip.offset)),
  );
  const start = times[0],
    end = times.at(-1);
  if (now > end || now < end - 9 * 24 * hourMs) return null;
  if (!key?.trim() || !credit?.trim())
    throw new Error("Missing API key or approved attribution");
  const res = await request(endpoint, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
    headers: { "x-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      points: [trip.metservice.offshore],
      variables,
      time: {
        from: new Date(start).toISOString(),
        interval: "6h",
        repeat: (end - start) / (6 * hourMs) + 1,
      },
    }),
  });
  if (!res.ok) throw new Error("Point Forecast returned HTTP " + res.status);
  const data = await res.json();
  const stamps = data.dimensions.time.data.map((s) => Date.parse(s));
  const [air, wave, wind] = variables.map((name) => data.variables[name]);
  const forecasts = {};
  for (const [i, date] of dates.entries()) {
    forecasts[date] = hours.map((hour, j) => {
      const k = stamps.indexOf(times[i * hours.length + j]);
      if (k < 0) throw new Error("Unmatched forecast time");
      const tempC = Math.round(
        readValue(air, k, {
          degreeK: (v) => v - 273.15,
          degreeC: (v) => v,
          K: (v) => v - 273.15,
        }),
      );
      const waveM = Number(
        readValue(wave, k, {
          m: (v) => v,
          meter: (v) => v,
          metre: (v) => v,
        }).toFixed(1),
      );
      const gustKmh = Math.round(
        readValue(wind, k, {
          "m/s": (v) => v * 3.6,
          "m.s-1": (v) => v * 3.6,
          "m s-1": (v) => v * 3.6,
          "km/h": (v) => v,
          knot: (v) => v * 1.852,
        }),
      );
      if (
        tempC < -30 ||
        tempC > 60 ||
        waveM < 0 ||
        waveM > 50 ||
        gustKmh < 0 ||
        gustKmh > 500
      )
        throw new Error("Out of range forecast");
      return { hour, tempC, waveM, gustKmh };
    });
  }
  return { fetchedAt: new Date(now).toISOString(), forecasts, credit };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const trip = JSON.parse(await readFile("trip.json", "utf8"));
  const result = await forecast(
    trip,
    process.env.METOCEAN_API_KEY,
    process.env.METOCEAN_ATTRIBUTION,
  );
  if (result)
    await writeFile("forecast.generated.json", JSON.stringify(result));
  else if (process.env.GITHUB_OUTPUT) {
    await appendFile(process.env.GITHUB_OUTPUT, "outside=true\n");
  }
}
