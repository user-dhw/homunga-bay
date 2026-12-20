import { useEffect, useState } from "react";
import { ArrowUpRight, CloudSun, Waves, RefreshCw } from "lucide-react";
import t from "./trip.json";

type Day = (typeof t.days)[number];
type Point = { hour: string; tempC: number; waveM: number; gustKmh: number };
type Report = {
  fetchedAt: string;
  forecasts: Record<string, Point[]>;
  credit: string;
};
const source = t.metservice;
const reports = import.meta.glob<Report>("./forecast.generated.json", {
  eager: true,
  import: "default",
});
const report = reports["./forecast.generated.json"];
const stamp = new Intl.DateTimeFormat("sv-SE", {
  timeZone: t.zone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const localTime = (iso: string) => stamp.format(new Date(iso));

export function Forecast({
  day,
  now,
  today,
}: {
  day: Day;
  now: number;
  today: string;
}) {
  const brief = day.brief;
  const points = report?.forecasts[day.date];
  const updated = points ? report.fetchedAt : brief.updatedAt;
  const outdated = now - Date.parse(updated) >= (points ? 12 : 24) * 3600000;
  return (
    <div className="card sky forecast">
      <b>MetService · {day.date.slice(5).replace("-", "/")} 出行参考</b>
      {points ? (
        <>
          <h3>
            <Waves />
            Waihī Beach 近海
          </h3>
          <p>MetOcean 定点模式 · 气温 / 有效浪高 / 阵风</p>
          {points.map((p) => (
            <p key={p.hour}>
              {p.hour}　{p.tempC}°C · {p.waveM} m · {p.gustKmh} km/h
            </p>
          ))}
          <p>
            <i>{report.credit}</i>
          </p>
        </>
      ) : brief.date === day.date ? (
        <>
          <h3>
            <CloudSun /> {brief.temperatures} <span>Thames 参考气温</span>
          </h3>
          <p>Coromandel 地区{brief.weather}</p>
          <p className="fine">区域预报发布于 {localTime(brief.issuedAt)}</p>
          <h3>
            <Waves /> Waihī Beach 海浪
          </h3>
          <p>{brief.waves}</p>
          <p>16:00 阵风约 {brief.gustKmh} km/h。</p>
          <a className="surf-link" href={source.surf}>
            查看最新风浪
            <ArrowUpRight />
          </a>
        </>
      ) : (
        <p>此日期暂无摘要，请查看下方官方预报。</p>
      )}
      {(points || brief.date === day.date) && (
        <div className="stamp">
          {points ? "模式数据获取于" : "摘要更新于"} {localTime(updated)} NZDT
          <br />
          {today > day.date
            ? "历史预报，仅供回顾"
            : outdated
              ? "预报可能已过期，请查看下方官方预报"
              : points
                ? "定点预报 · 非实时观测"
                : "手动整理 · 非实时观测"}
        </div>
      )}
    </div>
  );
}

export function OfficialWeather({ today }: { today: string }) {
  const [online, setOnline] = useState(navigator.onLine);
  const [version, reload] = useState(0);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    const refresh = () => {
      if (!document.hidden && navigator.onLine) reload((n) => n + 1);
    };
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    const timer = window.setInterval(refresh, 3600000);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
      clearInterval(timer);
    };
  }, []);
  return (
    <div className="card official">
      <div>
        <b>MetService 官方预报</b>
        <p>
          Thames
          三日预报从今天起算，不随出行日期切换。页面打开期间，联网时每小时重新加载。
        </p>
        <p>
          出发前请核对 Waihī Beach 风浪及沿岸预警。附近预报点与 Homunga Bay
          现场可能有差异。
        </p>
        <div className="sources">
          <a href={source.land}>
            Waihi 七天预报
            <ArrowUpRight />
          </a>
          <a href={source.surf}>
            Waihī Beach 海浪
            <ArrowUpRight />
          </a>
          <a href={source.marine}>
            沿岸预报与预警
            <ArrowUpRight />
          </a>
        </div>
      </div>
      {online ? (
        <div className="widget">
          <iframe
            id="widget-iframe"
            key={today + "-" + version}
            width="300"
            height="195"
            title="MetService · Thames 三日预报"
            loading="lazy"
            src={source.widget}
          />
          <button onClick={() => reload((n) => n + 1)}>
            <RefreshCw />
            重新加载官方组件
          </button>
        </div>
      ) : (
        <p role="status">当前离线，恢复网络后将自动加载官方预报。</p>
      )}
    </div>
  );
}
