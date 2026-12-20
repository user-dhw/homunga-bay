/// <reference types="vite/client" />
import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { motion } from "framer-motion";
import {
  Waves,
  Share2,
  Navigation,
  ArrowDown,
  ArrowUp,
  Users,
  Car,
  Backpack,
  Utensils,
  CalendarDays,
  MapPin,
  Copy,
  Cloud,
  CloudSun,
  Footprints,
  Sun,
  Leaf,
  Baby,
  Tent,
  Fish,
  Home,
  ListChecks,
  Clock,
  ArrowUpRight,
  CalendarPlus,
  Route,
} from "lucide-react";
import t from "./trip.json";
import "./style.css";
const nav = ["首页", "地点", "天气", "行程", "清单", "提醒"];
const groups = t.groups as [string, string[], string][];
const items = groups.flatMap(([_, a]) => a);
const optional = (x: string) => groups[3][1].includes(x) || x.includes("可选");
function Packing() {
  const [done, set] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.bay || "[]");
    } catch {
      return [];
    }
  });
  const [filter, toggle] = useState(false);
  function save(a: string[]) {
    set(a);
    try {
      localStorage.bay = JSON.stringify(a);
    } catch {
      alert("浏览器未允许本地保存");
    }
  }
  return (
    <div className="card">
      <div className="grid grid-cols-2 gap-6">
        {["必备", "可选"].map((label, i) => {
          const a = items.filter((x) => +optional(x) === i),
            n = a.filter((x) => done.includes(x)).length;
          return (
            <div key={label}>
              <b>
                {label}　{n}/{a.length}
              </b>
              <progress className="w-full" value={n} max={a.length} />
            </div>
          );
        })}
      </div>
      <div className="flex justify-between my-5">
        <label>
          <input
            type="checkbox"
            checked={filter}
            onChange={() => toggle(!filter)}
          />{" "}
          仅看未完成
        </label>
        <button onClick={() => confirm("清空本机全部准备记录？") && save([])}>
          重置清单
        </button>
      </div>
      {groups.map(([name, a, note], i) => (
        <details key={name} open={!i || filter}>
          <summary>
            {name} · {a.filter((x) => done.includes(x)).length}/{a.length}
          </summary>
          <p>{note}</p>
          <div className="grid sm:grid-cols-2">
            {a.map((x) =>
              filter && done.includes(x) ? null : (
                <label key={x}>
                  <input
                    type="checkbox"
                    checked={done.includes(x)}
                    onChange={(e) =>
                      save(
                        e.target.checked
                          ? [...done, x]
                          : done.filter((v) => v !== x),
                      )
                    }
                  />
                  <span>{x}</span>
                </label>
              ),
            )}
          </div>
        </details>
      ))}
    </div>
  );
}
function Tide({ d }: { d: (typeof t.days)[number] }) {
  const x = (v: string) => {
    const [h, m] = v.split(":").map(Number);
    return 23 + (h + m / 60) * 14;
  };
  const [a, b] = d.建议赶海时间.split("–").map(x);
  const pts = d.tides.map(([v, h]) => [x(v), 122 - 38 * +h]);
  let path = "M" + pts[0];
  pts.slice(1).forEach(([X, Y], i) => {
    const [u, v] = pts[i],
      m = (u + X) / 2;
    path += " C" + [m, v, m, Y, X, Y].join(" ");
  });
  return (
    <svg
      viewBox="0 0 354 151"
      className="w-full max-w-2xl mx-auto my-5"
      fontSize="10"
      fill="#456579"
    >
      {[0, 1, 2].map((h) => (
        <g key={h} transform={"translate(0 " + (122 - 38 * h) + ")"}>
          <text>{h}m</text>
          <path d="M23 0H352" stroke="#dce8ec" />
        </g>
      ))}
      <rect x={a} width={b - a} height="123" fill="#baf3ee" />
      <path d={path + " V122 H" + pts[0][0] + "Z"} fill="#089aba20" />
      <path d={path} fill="none" stroke="#087f8c" strokeWidth="2" />
      {pts.map(([u, v], i) => (
        <g
          key={i}
          textAnchor="middle"
          fill={i === 2 ? "#087f8c" : "#123047"}
          fontWeight={i === 2 ? 800 : 500}
        >
          <circle cx={u} cy={v} r="4" />
          <text x={u} y={v - 12}>
            {i % 2 ? "高" : "低"} {d.tides[i][1]}m
          </text>
          <text x={u} y="141">
            {d.tides[i][0]}
          </text>
        </g>
      ))}
    </svg>
  );
}
function App() {
  const [i, select] = useState(0),
    [now, tick] = useState(Date.now),
    [solid, setSolid] = useState(false),
    [active, mark] = useState(0),
    [toast, msg] = useState("");
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    function check() {
      setSolid(scrollY > 80);
      mark(
        nav.reduce(
          (v, _, j) =>
            (document.getElementById("s" + j)?.getBoundingClientRect().top ??
              999) < 180
              ? j
              : v,
          0,
        ),
      );
    }
    check();
    window.addEventListener("scroll", check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("scroll", check);
    };
  }, []);
  const d = t.days[i],
    date = d.date,
    low = d.重点关注低潮;
  const events = t.events.map(([time, ...rest], j) => [
    j === 6
      ? low
      : time.replace(/\d+(?=:)/g, (h) => String(+h + d.shift).padStart(2, "0")),
    ...rest,
  ]);
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: t.zone }).format(
    now,
  );
  const left = Math.ceil(
    (Date.parse(date + "T" + events[0][0] + ":00" + t.offset) - now) / 60000,
  );
  const format = (date: string, weekday = false) =>
    new Date(date).toLocaleDateString(
      weekday ? "en-US" : "zh-CN",
      weekday
        ? { weekday: "long", timeZone: t.zone }
        : { month: "long", day: "numeric", weekday: "short", timeZone: t.zone },
    );
  function calendar() {
    const utc = (v: string) =>
      new Date(date + "T" + v + ":00" + t.offset)
        .toISOString()
        .replace(/[-:]/g, "")
        .split(".")[0] + "Z";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//Bay//Trip//ZH",
            "BEGIN:VEVENT",
            "UID:" + date + "@user-dhw.github.io",
            "DTSTAMP:" +
              new Date().toISOString().replace(/[-:]/g, "").split(".")[0] +
              "Z",
            "DTSTART:" + utc(events[0][0]),
            "DTEND:" + utc(events.at(-1)![0].slice(-5)),
            "SUMMARY:" + t.bay + " · 海边赶海",
            "LOCATION:" + t.park,
            "DESCRIPTION:" + events[1][0] + " 停车集合 · " + low + " 低潮",
            "END:VEVENT",
            "END:VCALENDAR",
            "",
          ].join("\r\n"),
        ],
        { type: "text/calendar" },
      ),
    );
    a.download = date + ".ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      msg("已复制" + (value === t.address ? "停车场地址" : "网站链接"));
      setTimeout(() => msg(""), 2400);
    } catch {
      prompt("请长按复制", value);
    }
  }
  async function share() {
    if (navigator.share)
      try {
        return await navigator.share({
          title: document.title,
          url: location.href,
        });
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    await copy(location.href);
  }
  const tabs = (
    <div className="tabs">
      {t.days.map((v, j) => (
        <button key={j} aria-pressed={j === i} onClick={() => select(j)}>
          {format(v.date)} · {j ? "备选" : "推荐"}
        </button>
      ))}
    </div>
  );
  const heading = (en: string, cn: string) => (
    <>
      <small>{en}</small>
      <h2>{cn}</h2>
    </>
  );
  return (
    <>
      <header className={solid ? "solid" : ""}>
        <div className="wrap flex justify-between items-center">
          <a href="#s0" className="brand">
            <Waves /> Homunga Bay
          </a>
          <nav>
            {nav.map((v, j) => (
              <a
                key={v}
                className={active === j ? "active" : ""}
                href={"#s" + j}
              >
                {v}
              </a>
            ))}
          </nav>
          <button className="share" onClick={share}>
            <Share2 />
            分享
          </button>
        </div>
      </header>
      <section id="s0">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="wrap"
        >
          <small>HOMUNGA BAY　 /　 A DAY BY THE OCEAN</small>
          <h1>一起去赶海</h1>
          <div className="subtitle">
            吹海风，听海浪，享受属于我们的夏日时光。
          </div>
          <div className="meta">
            <span>
              <CalendarDays />
              {date.replaceAll("-", ".")} · {format(date, true).toUpperCase()}
            </span>
            <span>
              <MapPin />
              {t.city} → {t.bay}
            </span>
          </div>
          <div className="tags">
            {[Users, Car, Backpack, Utensils].map((Icon, j) => (
              <span key={j}>
                <Icon />
                {[t.people + "同行", "当天往返", "轻装徒步", "海边野餐"][j]}
              </span>
            ))}
          </div>
          <div className="flex gap-3">
            <a className="btn" href="#s3">
              查看行程
              <ArrowDown />
            </a>
            <a className="btn glass" href={t.maps}>
              <Navigation />
              一键导航
            </a>
          </div>
          <div className="count">
            <Clock />
            {today === date ? (
              "今天出发"
            ) : today > date ? (
              "本次旅程已结束"
            ) : (
              <>
                距离出发还有 <strong>{Math.floor(left / 1440)}</strong> 天{" "}
                <strong>{Math.floor(left / 60) % 24}</strong> 小时{" "}
                <strong>{left % 60}</strong> 分钟
              </>
            )}
          </div>
        </motion.div>
      </section>
      <main className="wrap">
        <section>
          <div className="flex flex-wrap gap-4 justify-between items-center">
            <div>{heading("Trip overview", "出行概览")}</div>
            {tabs}
          </div>
          <p>
            {date.slice(0, 4)} 年 · {format(date)}（暂定） · 新西兰当地时间 ·{" "}
            {t.people}
          </p>
          <div className="card grid sm:grid-cols-2 lg:grid-cols-4 gap-7 my-6">
            {[Car, MapPin, Footprints, Clock].map((Icon, j) => (
              <div key={j}>
                <Icon className="mb-3" />
                <b>
                  {
                    [
                      events[0][0] + " " + t.city + " 出发",
                      events[1][0] + " 集合",
                      t.distance,
                      events.at(-1)![0] + " 返回",
                    ][j]
                  }
                </b>
                <p>{[t.drive, t.park, t.down, t.up][j]}</p>
              </div>
            ))}
          </div>
          <button onClick={calendar}>
            <CalendarPlus />
            添加到日历
          </button>
        </section>
        <section id="s1">
          {heading("Location", "我们在哪里集合？")}
          <div className="card grid md:grid-cols-2 gap-6">
            <div>
              <b>{t.park}</b>
              <p>{t.address}</p>
              <div className="flex flex-wrap gap-4 my-5">
                <a className="btn" href={t.maps}>
                  <Navigation />
                  Google Maps 导航
                </a>
                <button onClick={() => copy(t.address)}>
                  <Copy />
                  复制地址
                </button>
              </div>
              {[
                t.city + " 自驾出发",
                t.park + " 停车集合",
                "沿牧场标记步道下山",
                t.bay + " 海滩",
                "原路返回停车场",
              ].map((x) => (
                <div className="my-2" key={x}>
                  ·　{x}
                </div>
              ))}
            </div>
            <iframe
              title="停车场地图"
              loading="lazy"
              src={
                "https://maps.google.com/maps?q=" +
                encodeURIComponent(t.address) +
                "&z=14&output=embed"
              }
            />
          </div>
          <aside>
            从 Ngatitangata Road 尽头进入，请勿导航至 Waihi Beach
            海滩入口。返程有较长陡坡，请控制背包重量，出发前确认步道开放状态。
          </aside>
        </section>
        <section id="s2">
          {heading("Weather & tides", "天气与潮汐")}
          {tabs}
          <p>Waihi Beach 附近参考预报 · 静态更新于 {t.updated}</p>
          <div className="grid lg:grid-cols-[2fr_3fr] gap-5 mt-6">
            <div className="card sky">
              <h3>
                {i ? <CloudSun /> : <Cloud />}
                {d.天气}　{d.气温}
              </h3>
              <div className="grid grid-cols-2 gap-4">
                {Object.entries(d)
                  .slice(2, 13)
                  .map(([k, v]) => (
                    <div key={k}>
                      <p>{k}</p>
                      {String(v)}
                    </div>
                  ))}
              </div>
            </div>
            <div className="card self-start">
              <h3>
                日间最低潮　{low} · {d.tides[2][1]}m
              </h3>
              <b>建议赶海　{d.建议赶海时间}</b>
              <Tide d={d} />
              <p>附近预测点 · 四点插值示意 · 浅青色为建议赶海时段</p>
            </div>
          </div>
          <aside>
            天气及海况可能发生变化，请以出发前最新预报和现场实际情况为准。
          </aside>
        </section>
        <section id="s3">
          {heading("Itinerary", "当日行程")}
          {tabs}
          <p>所有时间均为计划时间，可根据现场情况调整。</p>
          <div className="card mt-6">
            {events.map(([time, title, body], j) => {
              const Icon = [
                Car,
                Users,
                Footprints,
                MapPin,
                Utensils,
                Fish,
                Waves,
                Backpack,
                Route,
                MapPin,
                Car,
                Home,
              ][j];
              return (
                <motion.div
                  initial={{ y: 10 }}
                  whileInView={{ y: 0 }}
                  viewport={{ once: true }}
                  className="event"
                  key={j}
                >
                  <time>{time}</time>
                  <Icon />
                  <div>
                    <b>{title}</b>
                    <p>{body}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>
        <section id="s4">
          {heading("Packing checklist", "出行物品清单")}
          <Packing />
        </section>
        <section id="s5">
          {heading("Travel tips", "温馨提示")}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8 my-8">
            {t.tips.map(([k, v], j) => {
              const Icon = [
                Backpack,
                Utensils,
                Sun,
                Waves,
                Leaf,
                Route,
                Baby,
                Tent,
                Fish,
              ][j];
              return (
                <div key={k}>
                  <b>
                    <Icon /> {k}
                  </b>
                  <p>{v}</p>
                </div>
              );
            })}
          </div>
          <div className="flex gap-5 flex-wrap">
            {t.links.map(([k, v]) => (
              <a key={k} href={v}>
                {k}
                <ArrowUpRight />
              </a>
            ))}
            <a href="tel:111">紧急电话 111</a>
          </div>
        </section>
      </main>
      <footer>
        <Waves />
        <h2>See you at the beach.</h2>带上好心情，一起去看海。
        <p>Homunga Bay · Summer 2026</p>
        <a href="https://commons.wikimedia.org/wiki/File:Overlooking_New_Chums_Beach.jpg">
          New Chums Beach · Pseudopanax · 已压缩
        </a>
        　
        <a href="https://creativecommons.org/licenses/by-sa/3.0/">
          CC BY-SA 3.0
        </a>
      </footer>
      {active > 0 && (
        <a className="up btn" aria-label="返回顶部" href="#s0">
          <ArrowUp />
        </a>
      )}
      <div className="dock">
        {[Home, Navigation, Clock, ListChecks].map((Icon, j) => {
          const n = [0, 1, 3, 4][j];
          return (
            <a
              key={j}
              href={"#s" + n}
              className={
                active === n ||
                (active === 2 && j === 1) ||
                (active === 5 && j === 3)
                  ? "active"
                  : ""
              }
            >
              <Icon />
              {j === 1 ? "导航" : nav[n]}
            </a>
          );
        })}
      </div>
      {toast && <output>{toast}</output>}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register(import.meta.env.BASE_URL + "sw.js");
