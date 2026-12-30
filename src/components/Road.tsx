import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { money } from "../lib/cars";
import { eventById, type Level } from "../lib/events";
import type { Told } from "../lib/life";
import { drawScene } from "../lib/scenery";
import { track } from "../lib/site";
import { CarShape, paintOf } from "./CarShape";

/** Months of driving per second, and how long the road waits at each sign. */
const SPEED = 3.6, HOLD = 4200;
const LANE = 88;
export const LEVEL: Record<Level, string> = { 2: "Handles it", 1: "Copes", 0: "Struggles" };

export function Mark({ level }: { level: Level }) {
  return (
    <svg viewBox="0 0 20 20" className={`mark m${level}`} role="img" aria-label={LEVEL[level]}>
      <circle cx="10" cy="10" r="10" />
      <path d={level === 2 ? "M5.5 10.5l3 3 6-7" : level === 1 ? "M5.5 10h9" : "M6.2 6.2l7.6 7.6M13.8 6.2l-7.6 7.6"} />
    </svg>
  );
}

export interface Cue { index: number; n: number }

/** The drive: one lane per car. Whoever has cost the least is in front. */
export function Road({ told, cue, head, winner, onFinish }: { told: Told; cue: Cue | null; head: string; winner: string | null; onFinish: () => void }) {
  const { runs, moments, life } = told;
  const end = life.years * 12;
  const [t, setT] = useState(0);
  /** Which sign we are stopped at or just passed. */
  const [at, setAt] = useState<number | null>(null);
  /** Keeps the snow falling while the cars wait at a sign. */
  const [tick, setTick] = useState(0);
  const [playing, setPlaying] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), root = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(1000);
  const calm = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const now = useRef({ t: 0, at: null as number | null, hold: 0 });

  const go = useCallback((month: number, index: number | null) => {
    now.current = { t: month, at: index, hold: index == null ? 0 : performance.now() + HOLD };
    setT(month); setAt(index);
  }, []);

  // A change to the life shows itself: the road jumps to the moment that changed.
  const cued = useRef(0);
  useEffect(() => {
    if (!cue || cue.n === cued.current) return;
    cued.current = cue.n;
    setPlaying(false);
    if (cue.index >= 0 && moments[cue.index]) go(moments[cue.index].month, cue.index); else go(0, null);
  }, [cue, moments, go]);
  // Fewer years or events can leave us past the end of the road.
  useEffect(() => {
    const n = now.current;
    if (n.t > end || (n.at != null && n.at >= moments.length)) go(Math.min(n.t, end), null);
  }, [end, moments.length, go]);

  useEffect(() => {
    const seen = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    seen.observe(box.current!);
    return () => seen.disconnect();
  }, []);

  const finish = useRef(onFinish);
  useEffect(() => { finish.current = onFinish; });
  useEffect(() => {
    if (!playing) return;
    let frame = 0, last = performance.now();
    const step = (clock: number) => {
      const n = now.current, dt = Math.min(0.05, (clock - last) / 1000);
      last = clock;
      if (n.hold > clock) { if (!calm) setTick(clock); frame = requestAnimationFrame(step); return; }
      const next = (n.at ?? -1) + 1 < moments.length && (n.at == null ? moments.findIndex((m) => m.month >= n.t) : n.at + 1);
      const sign = typeof next === "number" && next >= 0 ? moments[next] : null;
      const to = calm ? (sign ? sign.month : end) : Math.min(end, n.t + dt * SPEED);
      if (sign && to >= sign.month) { n.t = sign.month; n.at = next as number; n.hold = clock + HOLD; setAt(n.at); }
      else n.t = to;
      setT(n.t);
      if (n.t >= end && !(n.hold > clock)) { setPlaying(false); finish.current(); return; }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, moments, end, calm]);

  const height = 96 + runs.length * LANE + 34;
  useEffect(() => {
    const c = canvas.current!, ratio = Math.min(2, devicePixelRatio || 1);
    if (c.width !== Math.round(width * ratio) || c.height !== Math.round(height * ratio)) { c.width = Math.round(width * ratio); c.height = Math.round(height * ratio); }
    const g = c.getContext("2d")!;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawScene(g, { width, height, lanes: runs.length, lane: LANE, top: 96, t, moments, end, clock: calm ? 0 : performance.now() });
  }, [t, tick, width, height, runs.length, moments, end, calm]);

  const spent = (i: number) => { const p = runs[i].path, a = Math.min(end, Math.floor(t)), b = Math.min(end, a + 1); return p[a] + (p[b] - p[a]) * (t - a); };
  /** The biggest gap the whole way sets the scale, so the lead only means one thing. */
  const gap = useMemo(() => Math.max(8000, ...Array.from({ length: end + 1 }, (_, m) => { const v = runs.map((r) => r.path[m]); return Math.max(...v) - Math.min(...v); })), [runs, end]);
  const costs = runs.map((_, i) => spent(i));
  const most = Math.max(...costs);
  const nose = 84, room = Math.max(60, width - nose - 24);
  const place = (i: number) => 12 + ((most - costs[i]) / gap) * room;

  const moment = at == null ? null : moments[at];
  const talking = moment && t - moment.month < 3;
  const done = t >= end && !talking;
  const said = (i: number) => (talking ? runs[i].judged[at!] : null);
  const year = Math.min(life.years, Math.floor(t / 12) + 1);
  const passed = at == null ? moments.filter((m) => m.month < t).length : at + 1;

  const play = () => {
    if (playing) { setPlaying(false); return; }
    if (t >= end) go(0, null);
    now.current.hold = 0;
    track("life_play");
    setPlaying(true);
    // On a phone the road can start half off the screen.
    const r = root.current!.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) root.current!.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: r.height > innerHeight ? "start" : "center" });
  };

  return (
    <section ref={root} className="drive" aria-label="The drive">
      <div className="scene" ref={box} style={{ height }}>
        <canvas ref={canvas} aria-hidden="true" />
        <div className={`gantry2${talking || done ? " lit" : ""}`} aria-live="polite">
          {talking ? <p key={at}><small>{moment.year ? `Year ${moment.year}` : "From the start"}</small> {eventById.get(moment.id)!.sign}</p>
            : done ? <p key="end"><small>{life.years} years later</small> {head}</p>
            : <p className="calm">{t === 0 ? "The less you spend, the further ahead" : `Year ${year}`}</p>}
        </div>
        {runs.map((r, i) => {
          const x = place(i), j = said(i), right = width - x - nose > x;
          return (
            <div className="track" key={r.id} style={{ top: 96 + i * LANE, height: LANE }}>
              <p className="tag"><b>{r.short}</b> <span>{money(Math.round(costs[i] / 100) * 100)}</span>
                <span className="marks">{r.judged.slice(0, passed).map((x, k) => <Mark key={moments[k].id} level={x.level} />)}</span></p>
              <div className={`mover${j?.level === 0 ? " stuck" : ""}${playing && !(talking && now.current.hold > performance.now()) ? " going" : ""}`} style={{ transform: `translateX(${x}px)` }}>
                <CarShape cls={r.car.cls} paint={r.mine ? "#D98B73" : paintOf(r.car.powers[0])} lit={done ? r.id === winner : true} />
                {j?.level === 0 && <i className="hazard" />}
              </div>
              {j && <p key={at} className={`bubble b${j.level}${right ? "" : " left"}`} style={right ? { left: x + nose + 8, maxWidth: Math.max(110, width - x - nose - 20) } : { right: width - x + 8, maxWidth: Math.max(110, x - 20) }}>{j.says}</p>}
            </div>);
        })}
      </div>
      <div className="wheel">
        <button className="yellow" onClick={play}>{playing ? "Pause" : t >= end ? "Drive it again" : t > 0 ? "Keep driving" : `Drive ${life.years} years`}</button>
        <div className="scrub">
          <div className="posts2" aria-hidden="true">{moments.map((m, i) => <i key={m.id} className={i < passed ? "past" : ""} style={{ left: `${(m.month / end) * 100}%` }} />)}</div>
          <input type="range" min={0} max={end} step={1} value={Math.round(t)} aria-label="Where you are in time" aria-valuetext={t >= end ? "The end" : `Year ${year}, month ${Math.floor(t % 12) + 1}`}
            onChange={(e) => { const m = +e.target.value; setPlaying(false); let i = -1; moments.forEach((x, k) => { if (x.month <= m) i = k; }); go(m, i < 0 ? null : i); }} />
          <div className="years" aria-hidden="true">{Array.from({ length: life.years }, (_, i) => <span key={i}>{width < 560 ? i + 1 : `Year ${i + 1}`}</span>)}</div>
        </div>
        <button className="ghost" onClick={() => { setPlaying(false); go(end, moments.length && moments[moments.length - 1].month > end - 3 ? null : moments.length ? moments.length - 1 : null); }}>Skip to the end</button>
      </div>
    </section>
  );
}
