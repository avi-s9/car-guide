import { useEffect, useRef, useState } from "react";
import { DECADES, DECK, decadeOf } from "../lib/deck";
import { track } from "../lib/site";
import { ENOUGH, packTaste, type Who } from "../lib/taste";
import { Screen } from "./Screen";

const KEY = "blindspot-drive-in";
const blank = () => DECK.map(() => 0);
const saved = (): number[] => { try { const r = JSON.parse(sessionStorage.getItem(KEY) ?? "null"); return Array.isArray(r) && r.length === DECK.length && r.every((n) => [0, 1, 2, 3].includes(n)) ? r : blank(); } catch { return blank(); } };
const keep = (r: number[] | null) => { try { if (r) sessionStorage.setItem(KEY, JSON.stringify(r)); else sessionStorage.removeItem(KEY); } catch { /* private mode */ } };

const SAY = ["Not for me", "It's nice", "I want it"];

let horn: AudioContext | null = null;
/** Two notes, a third apart, like a real car horn. */
function honk() {
  try {
    horn ??= new AudioContext();
    const t = horn.currentTime, g = horn.createGain();
    g.connect(horn.destination);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 0.02); g.gain.setValueAtTime(0.06, t + 0.2); g.gain.linearRampToValueAtTime(0, t + 0.28);
    for (const f of [349, 440]) { const o = horn.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + 0.3); }
  } catch { /* no sound here */ }
}

/** The back of a parked car, looking up at the screen. */
function Parked({ tall, paint }: { tall: number; paint: string }) {
  return (
    <svg viewBox="0 0 120 90" className="parked-car">
      <path className="beam" d="M22 62L-10 0H52ZM98 62L68 0H130Z" />
      <path d={`M10 84V58Q12 50 22 48L32 ${40 - tall}Q34 ${34 - tall} 42 ${34 - tall}H78Q86 ${34 - tall} 88 ${40 - tall}L98 48Q108 50 110 58V84Z`} fill={paint} />
      <path d={`M33 47L40 ${42 - tall}H80L87 47Z`} fill="#3a4a60" /><path d="M16 84H32V90H16ZM88 84H104V90H88Z" fill="#07090d" /><path className="taillamp" d="M14 58H28V66H14ZM92 58H106V66H92Z" /><path d="M48 66H72V75H48Z" fill="#cfcab8" opacity=".5" />
    </svg>
  );
}

export function DriveIn({ rival, onDone, onQuit }: { rival: Who | null; onDone: (code: string) => void; onQuit: () => void }) {
  const [got, setGot] = useState(saved);
  const first = got.findIndex((r) => !r);
  const [at, setAt] = useState(first > 0 ? first : 0);
  const [on, setOn] = useState(first > 0);
  const [did, setDid] = useState<number | null>(null);
  const [loud, setLoud] = useState(false);
  const timer = useRef<number>();
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { if (on) head.current?.focus({ preventScroll: true }); }, [on]);

  const car = DECK[at], seen = got.filter(Boolean).length, decade = decadeOf(car);
  const finish = (r: number[]) => { keep(null); onDone(packTaste(r)); };
  const react = (n: number) => {
    if (did != null || !on) return;
    const next = got.map((r, i) => (i === at ? n : r));
    setGot(next); keep(next); setDid(n);
    if (n === 3 && loud) honk();
    timer.current = window.setTimeout(() => {
      setDid(null);
      if (at === DECK.length - 1) finish(next); else setAt(at + 1);
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 120 : n === 3 ? 620 : 380);
  };
  const start = () => { track("show_start"); setOn(true); window.scrollTo(0, 0); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (["1", "2", "3"].includes(e.key)) react(+e.key);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });

  const who = rival?.name || "Your friend";
  return (
    <main className={`drivein did-${did ?? 0}`}>
      <div className="stars" aria-hidden="true" />
      <div className="bigscreen">
        <div className="bigscreen-in">
          {on ? <Screen key={car.id} car={car} move={did === 1 ? "drive-off" : did === 3 ? "hop" : "drive-in"} /> : (
            <div className="titlecard">
              <p>{rival ? `${who} dares you` : "Tonight at the drive-in"}</p>
              <h1>What do you love in a car?</h1>
              <p>24 cars, eight decades, one tap each. We work out your taste, then find the new cars that have it{rival ? `, and where you and ${rival.name || "they"} would agree` : ""}.</p>
              <button className="yellow" onClick={start}>Start the show</button>
            </div>)}
          {on && <span className="sayit" aria-hidden="true">{did === 3 ? "Honk!" : ""}</span>}
        </div>
      </div>
      {on && <div className="reel">
        <ol className="decades" aria-label={`Car ${at + 1} of ${DECK.length}`}>{DECADES.map((d) => (
          <li key={d} className={d === decade ? "now" : ""}><b>{String(d).slice(2)}s</b><span>{DECK.map((c, i) => decadeOf(c) === d && <i key={c.id} className={`r${got[i]}${i === at ? " here" : ""}`} />)}</span></li>))}</ol>
        <div className="billing"><h1 ref={head} tabIndex={-1} aria-live="polite">{car.year} {car.name}</h1><p>{car.line}</p></div>
        <div className="reacts">{SAY.map((s, i) => <button key={s} className={`react r${i + 1}${did === i + 1 ? " on" : ""}`} aria-pressed={did === i + 1 || (did == null && got[at] === i + 1)} onClick={() => react(i + 1)}>{s}</button>)}</div>
        <div className="reelnav">
          <button onClick={() => { if (did == null) { if (at) setAt(at - 1); else setOn(false); } }}>Back</button>
          <button aria-pressed={loud} onClick={() => { setLoud(!loud); if (!loud) honk(); }}>{loud ? "Horn on" : "Horn off"}</button>
          {seen >= ENOUGH && at < DECK.length - 1 && <button onClick={() => { if (did == null) finish(got); }}>End the show early</button>}
        </div>
      </div>}
      {!on && <div className="reelnav"><button onClick={onQuit}>Back</button></div>}
      <div className="crowd" aria-hidden="true"><Parked tall={4} paint="#1c2534" /><Parked tall={12} paint="#232030" /><Parked tall={0} paint="#1d2b2e" /><Parked tall={8} paint="#2b2229" /><Parked tall={2} paint="#1b2230" /></div>
    </main>
  );
}
