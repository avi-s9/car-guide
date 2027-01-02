import { useEffect, useMemo, useRef, useState } from "react";
import { CHECK_SOURCES, plan, report, reportText, type Answers, type Found, type Planned } from "../lib/inspect";
import { forget, keep, kept, shrink } from "../lib/photos";
import { track } from "../lib/site";
import { leadHash, yearOf, type Lead, type UsedCar } from "../lib/used";
import { Waiting, useUsed } from "./Used";

const CHOICES: [Found, string][] = [["ok", "Looks fine"], ["unsure", "Not sure"], ["bad", "Found a problem"]];
const MARK: Record<Found, string> = { ok: "M5 13l4 4L19 7", unsure: "M8 9a4 4 0 1 1 5.5 3.7c-1 .5-1.5 1.1-1.5 2.3M12 19v.5", bad: "M6 6l12 12M18 6L6 18" };
const saved = (k: string): { a: Answers; at: number } => { try { const s = JSON.parse(localStorage.getItem(k) ?? ""); return { a: s.a ?? {}, at: s.at ?? 0 }; } catch { return { a: {}, at: 0 }; } };

/** Small pictures of the photos taken. The addresses are let go when they change. */
function Shots({ photos, onDrop }: { photos: Blob[]; onDrop?: (i: number) => void }) {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => { const u = photos.map((p) => URL.createObjectURL(p)); setUrls(u); return () => u.forEach((x) => URL.revokeObjectURL(x)); }, [photos]);
  return <ul className="shots">{urls.map((u, i) => <li key={u}><a href={u} target="_blank" rel="noreferrer"><img src={u} alt={`Photo ${i + 1}`} /></a>{onDrop && <button onClick={() => onDrop(i)} aria-label={`Delete photo ${i + 1}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>}</li>)}</ul>;
}

function Walk({ car, lead }: { car: UsedCar; lead: Lead }) {
  const steps = useMemo(() => plan(car, lead.year), [car, lead.year]);
  const key = `${car.id}-${lead.year}`, store = `blindspot-check-${key}`;
  const [a, setA] = useState<Answers>(() => saved(store).a), [at, setAt] = useState(() => Math.min(steps.length, saved(store).at));
  const [photos, setPhotos] = useState<Record<string, Blob[]>>({}), [said, setSaid] = useState(""), [sure, setSure] = useState(false);
  const head = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  useEffect(() => { kept(key, steps.map((s) => s.id)).then((p) => setPhotos((now) => ({ ...p, ...now }))).catch(() => { /* photos just will not survive a reload */ }); }, [key, steps]);
  useEffect(() => { try { localStorage.setItem(store, JSON.stringify({ a, at })); } catch { /* private mode */ } }, [store, a, at]);
  useEffect(() => { if (!moved.current) return; window.scrollTo(0, 0); head.current?.focus({ preventScroll: true }); }, [at]);
  const go = (n: number) => { moved.current = true; setSaid(""); setAt(Math.max(0, Math.min(steps.length, n))); };
  const set = (id: string, x: Answers[string]) => setA((now) => ({ ...now, [id]: { ...now[id], ...x } }));
  const put = (id: string, list: Blob[]) => { setPhotos((p) => ({ ...p, [id]: list })); keep(key, id, list).catch(() => setSaid("This browser will not save photos, so they will be gone if you close the page.")); };
  const snap = async (id: string, files: FileList | null) => { if (!files?.length) return; const fresh = await Promise.all([...files].map(shrink)); put(id, [...(photos[id] ?? []), ...fresh]); };

  const dots = (
    <nav className="beats" aria-label="Checks">{steps.map((s, i) => <button key={s.id} className={a[s.id]?.found ? `f-${a[s.id].found}` : undefined} aria-current={i === at ? "step" : undefined} aria-label={`Check ${i + 1}, ${s.title}`} onClick={() => go(i)} />)}</nav>);
  const back = <a className="back" href={leadHash(lead)}>{lead.year} {car.name} case file</a>;

  if (at >= steps.length) {
    const r = report(steps, a), line = (s: Planned) => (
      <li key={s.id}><button className="link" onClick={() => go(steps.indexOf(s))}>{s.title}</button>{a[s.id]?.note && <p>{a[s.id].note}</p>}{photos[s.id]?.length > 0 && <Shots photos={photos[s.id]} />}</li>);
    const extra = steps.filter((s) => photos[s.id]?.length && !r.bad.includes(s) && !r.unsure.includes(s));
    return (
      <main className="check">
        <div className="check-in rep">
          {back}{dots}
          <h1 ref={head} tabIndex={-1} className={r.walk.length || r.bad.length ? "warn" : undefined}>{r.head}</h1>
          <p>{r.more}</p>
          {r.walk.length > 0 && <ul className="walk">{r.walk.map((w) => <li key={w}>{w}</li>)}</ul>}
          {r.bad.length > 0 && <section><h2>Problems you found</h2><ul>{r.bad.map(line)}</ul></section>}
          {r.unsure.length > 0 && <section><h2>Ask the mechanic about</h2><ul>{r.unsure.map(line)}</ul></section>}
          {r.skipped.length > 0 && <section><h2>Not checked</h2><ul>{r.skipped.map(line)}</ul></section>}
          {extra.length > 0 && <section><h2>Other photos</h2><ul>{extra.map(line)}</ul></section>}
          <div className="row noprint">
            <button className="yellow" onClick={async () => { const t = reportText(car, lead, r, a); try { await navigator.clipboard.writeText(t); setSaid("Copied. Send it to your mechanic."); } catch { setSaid(t); } }}>Copy the list</button>
            <button className="ghost" onClick={() => window.print()}>Print with photos</button>
            {sure
              ? <button className="ghost" onClick={() => { forget(key, steps.map((s) => s.id)).catch(() => {}); setPhotos({}); setA({}); setSure(false); go(0); }}>Yes, delete my answers and photos</button>
              : <button className="ghost" onClick={() => setSure(true)}>Start over</button>}
          </div>
          <p role="status" className="said">{said}</p>
          <p className="fine">Your answers and photos stay in this browser. We never see them. These checks follow advice from {CHECK_SOURCES.map((s, i) => <span key={s.url}>{i > 0 && (i === CHECK_SOURCES.length - 1 ? " and " : ", ")}<a href={s.url} target="_blank" rel="noreferrer">{s.name}</a></span>)}. They do not replace a mechanic.</p>
        </div>
      </main>);
  }
  const s = steps[at], mine = a[s.id];
  return (
    <main className="check">
      <div className="check-in">
        {back}{dots}
        <p className="step">{s.where}. Check {at + 1} of {steps.length}</p>
        <h1 ref={head} tabIndex={-1}>{s.title}</h1>
        {s.why && <p className="why2">{s.why}</p>}
        <p className="how2">{s.how}</p>
        <p className="flag"><strong>Red flags.</strong> {s.flag}</p>
        {s.snap && <div className="snap">
          <label className="ghost">Take a photo<input type="file" accept="image/*" capture="environment" multiple onChange={(e) => { snap(s.id, e.target.files); e.target.value = ""; }} /></label>
          <span>{s.snap}</span>
          {photos[s.id]?.length > 0 && <Shots photos={photos[s.id]} onDrop={(i) => put(s.id, photos[s.id].filter((_, k) => k !== i))} />}
        </div>}
        <div className="verdicts" role="group" aria-label="What did you find?">{CHOICES.map(([f, label]) => (
          <button key={f} className={`f-${f}`} aria-pressed={mine?.found === f} onClick={() => { set(s.id, { found: f }); if (f === "ok") go(at + 1); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={MARK[f]} /></svg>{label}</button>))}</div>
        {(mine?.found === "bad" || mine?.found === "unsure") && <>
          {mine.found === "bad" && s.walk && <p className="walk1"><strong>This one is a reason to leave.</strong> {s.walk}</p>}
          <label className="note">What did you see?<input value={mine.note ?? ""} onChange={(e) => set(s.id, { note: e.target.value })} placeholder="Rattle for two seconds, then quiet" /></label>
        </>}
        <p role="status" className="said">{said}</p>
        <div className="check-nav">
          <button className="link" onClick={() => go(at - 1)} disabled={!at}>Back</button>
          <button className={mine?.found ? "yellow" : "link"} onClick={() => go(at + 1)}>{mine?.found ? (at === steps.length - 1 ? "See the report" : "Next check") : "Skip"}</button>
        </div>
      </div>
    </main>
  );
}

export function Inspect({ lead }: { lead: Lead }) {
  const { file, lost, load } = useUsed();
  useEffect(() => { track("used_inspect"); }, []);
  if (!file) return <main className="check"><Waiting lost={lost} load={load} /></main>;
  const car = file.cars.find((c) => c.id === lead.id);
  if (!car || !yearOf(car, lead.year)) return <main className="check"><div className="check-in"><h1>No file on that one</h1><a className="yellow" href="#used">Look up another car</a></div></main>;
  return <Walk key={`${car.id}${lead.year}`} car={car} lead={lead} />;
}
