import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { list as joined, nameOf } from "../lib/cars";
import { VIN_RECALLS, NICB, NMVTIS, PARTS_ASKED, message, questions } from "../lib/inspect";
import { compareHash } from "../lib/compare";
import { listUrl, track } from "../lib/site";
import { EARLY, PART_NAME, STAMP, isAbout, leadHash, milesSay, moodOf, owners, partTitle, recallsFor, verdict, versusNew, yearOf, type Lead, type Part, type Recall, type Said, type UsedCar, type UsedYear } from "../lib/used";
import { CarShape } from "./CarShape";
import { Waiting, useUsed } from "./Used";
import { YearStrip } from "./YearStrip";

const TALL = 400;

/** Every year of this car against a height chart. Taller means more complaints, which is not what you want here. */
function LineUp({ car, lead }: { car: UsedCar; lead: Lead }) {
  const top = Math.min(TALL, Math.max(220, ...car.years.map((y) => y.i ?? 0)));
  const box = useRef<HTMLDivElement>(null);
  // On a phone the chart is wider than the screen, so start at the year in question.
  useEffect(() => { const b = box.current, me = b?.querySelector<HTMLElement>("[aria-current]"); if (b && me) b.scrollLeft = me.offsetLeft - b.clientWidth / 2; }, [lead.year]);
  if (car.years.every((y) => y.i == null)) return (
    <section className="case-part">
      <h2>Other years</h2>
      <p>We cannot rate one year of the {car.model} against another, because sales are not published in enough detail. Each year still has its own file.</p>
      <YearStrip car={car} at={lead.year} />
    </section>);
  return (
    <section className="case-part">
      <h2>The line-up</h2>
      <p>Complaints per car sold{car.covers ? `, counted across ${car.covers}` : ""}. Shorter is better. Tap a year to open its file.</p>
      <div className="lineup-scroll" ref={box}><div className="lineup2">
        {[100, 200, 300].filter((v) => v < top * 1.05).map((v) => <i key={v} className="height" style={{ bottom: `calc(30px + (100% - 62px) * ${v / top})` }}><span>{v === 100 ? "Average" : `${v / 100} times`}</span></i>)}
        {car.years.map((y) => (
          <a key={y.y} href={leadHash({ ...lead, year: y.y })} aria-current={y.y === lead.year ? "page" : undefined} aria-label={`${y.y}: ${y.i == null ? "no fair count" : `${y.i}, where 100 is average`}`}>
            <b>{y.i ?? "?"}</b>
            <span className={`m-${moodOf(y.i)}`} style={{ height: y.i == null ? 26 : `calc((100% - 62px) * ${Math.max(.03, Math.min(1, y.i / top))})` }} />
            <small>{y.y}</small>
          </a>))}
      </div></div>
      {lead.year >= EARLY && <p className="fine">Years from {EARLY} on are judged on fewer years of driving, so they can still change.</p>}
    </section>
  );
}

function Quotes({ year }: { year: UsedYear }) {
  const [said, setSaid] = useState<Said[] | "wait" | "lost" | null>(null), [part, setPart] = useState<Part | null>(year.p[0]?.[0] ?? null), [more, setMore] = useState(3);
  const load = () => { track("used_owners"); setSaid("wait"); owners(year).then(setSaid).catch(() => setSaid("lost")); };
  if (!year.n) return null;
  if (said === null) return <button className="ghost" onClick={load}>Read what owners wrote</button>;
  if (said === "wait") return <p role="status">Opening the statements…</p>;
  if (said === "lost") return <div className="row"><p>NHTSA did not answer.</p><button className="ghost" onClick={load}>Try again</button></div>;
  const list = part ? said.filter((s) => isAbout(s, part)) : said;
  return (
    <div className="quotes">
      <div className="chips2" role="group" aria-label="Show statements about">{year.p.map(([p]) => <button key={p} aria-pressed={part === p} onClick={() => { setPart(part === p ? null : p); setMore(3); }}>{partTitle(p)}</button>)}</div>
      {!list.length && <p>None of the newest statements are about that.</p>}
      {list.slice(0, more).map((s) => <blockquote key={s.id}><Long text={s.text} /><footer>Filed {s.when}. Report {s.id}</footer></blockquote>)}
      {list.length > more && <button className="link" onClick={() => setMore(more + 5)}>Show more</button>}
    </div>
  );
}
function Long({ text }: { text: string }) {
  const [all, setAll] = useState(false);
  const cut = text.length > 420 && !all;
  return <p>{cut ? `${text.slice(0, 380).replace(/\s\S*$/, "")}… ` : text}{cut && <button className="link" onClick={() => setAll(true)}>Read it all</button>}</p>;
}

function Recalls({ found, load, lead, car }: { found: Recall[] | "wait" | "lost"; load: () => void; lead: Lead; car: UsedCar }) {
  const [all, setAll] = useState(false);
  const list = Array.isArray(found) ? found : [];
  return (
    <section className="case-part">
      <h2>{Array.isArray(found) ? (list.length ? `${list.length} ${list.length === 1 ? "recall" : "recalls"} on record` : "Recalls") : "Recalls"}</h2>
      {found === "wait" && <p role="status">Asking NHTSA…</p>}
      {found === "lost" && <div className="row"><p>NHTSA did not answer, so check there yourself.</p><button className="ghost" onClick={load}>Try again</button></div>}
      {Array.isArray(found) && !list.length && <p>NHTSA lists none for the {lead.year} {car.model}. Check the VIN anyway.</p>}
      {list.length > 0 && <p>Not every car is in every recall. Dealers of the brand do recall repairs free, so ask for proof, or have them done.</p>}
      <a className="yellow" href={VIN_RECALLS} target="_blank" rel="noreferrer">Check this car's VIN at NHTSA</a>
      <div className="recalls">{list.slice(0, all ? undefined : 5).map((r) => (
        <details key={r.id} className={r.park ? "park" : undefined}>
          <summary><b>{r.part}</b><small>{r.when}{r.park && ". Do not drive or park it near a building until fixed"}</small></summary>
          <p>{r.what}</p>{r.risk && <p><strong>The risk.</strong> {r.risk}</p>}<p><strong>The fix.</strong> {r.fix}</p><p className="fine">Recall {r.id}</p>
        </details>))}</div>
      {!all && list.length > 5 && <button className="link" onClick={() => setAll(true)}>Show all {list.length}</button>}
    </section>
  );
}

/** Miles and price change what the page says, so they can be added here too. */
function Details({ lead }: { lead: Lead }) {
  const [miles, setMiles] = useState(lead.miles?.toString() ?? ""), [price, setPrice] = useState(lead.price?.toString() ?? "");
  const num = (s: string) => { const n = parseInt(s.replace(/[^\d]/g, "")); return Number.isFinite(n) ? n : null; };
  const save = (e: FormEvent) => { e.preventDefault(); location.hash = leadHash({ ...lead, miles: num(miles), price: num(price) }); };
  return (
    <form className="case-set" onSubmit={save}>
      <label>Miles on it<input inputMode="numeric" value={miles} onChange={(e) => setMiles(e.target.value)} placeholder="62,000" /></label>
      <label>Asking price<input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="$18,500" /></label>
      <button className="ghost">Update the file</button>
    </form>
  );
}

function Case({ car, year, lead }: { car: UsedCar; year: UsedYear; lead: Lead }) {
  const [recalls, setRecalls] = useState<Recall[] | "wait" | "lost">("wait"), [said, setSaid] = useState({ at: "", text: "" });
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    setRecalls("wait");
    recallsFor(year).then((r) => live && setRecalls(r)).catch(() => live && setRecalls("lost"));
    return () => { live = false; };
  }, [year, tries]);
  const mood = moodOf(year.i), v = verdict(car, lead.year), fresh = versusNew(car, lead.price);
  const qs = useMemo(() => questions(car, lead, Array.isArray(recalls) ? recalls.length : null), [car, lead, recalls]);
  const copy = async (at: string, text: string, ok: string) => { try { await navigator.clipboard.writeText(text); setSaid({ at, text: ok }); } catch { setSaid({ at, text }); } };
  const odd = lead.miles != null && year.m ? (lead.miles > year.m[1] ? "This one is past that, so ask what has already been fixed." : lead.miles >= year.m[0] ? "This one is right in that stretch." : "This one has not got there yet.") : "";
  return (
    <main className="case">
      <section className="night casetop">
        <div className="folder">
          <p className="tab">{lead.year} {car.name}</p>
          <div className="folder-in">
            <div>
              <h1>{v.head}</h1>
              <p>{v.more}</p>
              <div className="row">
                <a className="yellow" href={leadHash(lead, "check")} onClick={() => track("used_check")}>Inspect it with your phone</a>
                <button className="ghost" onClick={() => { track("used_share"); copy("link", listUrl(leadHash(lead)), "Link copied."); }}>Copy a link to this file</button>
              </div>
              <p role="status" className="said">{said.at === "link" && said.text}</p>
            </div>
            <div className="mug" aria-hidden="true"><CarShape cls={car.cls} paint="#EDE8DA" /><b className={`stamp s-${mood}`}>{STAMP[mood]}</b></div>
          </div>
        </div>
      </section>
      <div className="case-body">
        <section className="case-part thisone">
          <h2>This one</h2>
          {lead.miles != null && <p><strong>{lead.miles.toLocaleString("en-US")} miles.</strong> {milesSay(lead.year, lead.miles)}</p>}
          {year.g && <p><strong>{year.g[0] === year.g[1] ? year.g[0] : `${year.g[0]} to ${year.g[1]}`} mpg</strong> combined when new, depending on the version.</p>}
          {fresh && <p><strong>Against a new one.</strong> {fresh.say} <a href={compareHash([fresh.car.id])}>See what a new {nameOf(fresh.car)} costs to own</a></p>}
          <Details key={leadHash(lead)} lead={lead} />
        </section>
        <LineUp car={car} lead={lead} />
        {year.p.length > 0 && <section className="case-part">
          <h2>What owners report</h2>
          <p>{year.n.toLocaleString("en-US")} complaints filed with NHTSA so far. One can name several parts.</p>
          <ol className="culprits">{year.p.map(([p, n]) => <li key={p}><span>{partTitle(p)}</span><i style={{ "--w": `${n}%` } as React.CSSProperties} /><b>{n}%</b></li>)}</ol>
          {year.w.length > 0 && <div className="words"><h3>Words that keep coming up</h3><p>{year.w.map((w) => <q key={w}>{w}</q>)}</p></div>}
          {year.m && <p><strong>When.</strong> Of the owners who gave their mileage, half were between {year.m[0].toLocaleString("en-US")} and {year.m[1].toLocaleString("en-US")} miles. {odd}</p>}
          <Quotes key={year.y} year={year} />
        </section>}
        <Recalls found={recalls} load={() => setTries(tries + 1)} lead={lead} car={car} />
        <section className="case-part">
          <h2>Question the seller</h2>
          <p>{year.p.length ? `Starts with the basics, then goes after ${joined(year.p.slice(0, PARTS_ASKED).map(([p]) => PART_NAME[p]))}.` : "The basics, before you drive out there."}</p>
          <ol className="asks">{qs.map((q) => <li key={q}>{q}</li>)}</ol>
          <button className="yellow" onClick={() => { track("used_ask"); copy("ask", message(car, lead, qs), "Copied. Paste it into a message to the seller."); }}>Copy as a message</button>
          <p role="status" className="said">{said.at === "ask" && said.text}</p>
        </section>
        <section className="case-part">
          <h2>Check its past</h2>
          <ul className="past">
            <li><a href={NICB} target="_blank" rel="noreferrer">Stolen or written off?</a> Free, from the insurance industry's crime bureau.</li>
            <li><a href={NMVTIS} target="_blank" rel="noreferrer">Title and odometer history.</a> A few dollars, from approved sellers of the Justice Department's title records.</li>
          </ul>
        </section>
      </div>
      <section className="bridge">
        <div><h2>Going to see it?</h2><p>Sixteen checks, in order, on your phone. Take photos as you go and leave with a list for the mechanic.</p></div>
        <a className="yellow" href={leadHash(lead, "check")} onClick={() => track("used_check")}>Start the inspection</a>
      </section>
      <p className="how case-how">Complaint rates are from <a href="https://lemonindex.com/" target="_blank" rel="noreferrer">The Lemon Index</a> (CC BY 4.0). Complaints and recalls are from NHTSA, and mileage is from FuelEconomy.gov. Anyone can file a complaint and NHTSA does not confirm each one, so this is a clue, not a repair record. It cannot tell you how this exact car was treated. <a href="#used">Open another file</a></p>
    </main>
  );
}

export function CaseFile({ lead }: { lead: Lead }) {
  const { file, lost, load } = useUsed();
  if (!file) return <main className="case"><section className="night casetop"><Waiting lost={lost} load={load} /></section></main>;
  const car = file.cars.find((c) => c.id === lead.id), year = car && yearOf(car, lead.year);
  if (!car || !year) return <main className="case"><section className="night casetop"><div className="case-wait"><h1>No file on that one</h1><p>We cover cars from 2008 to 2025 that sold in large enough numbers to judge.</p><a className="yellow" href="#used">Look up another car</a></div></section></main>;
  return <Case key={`${car.id}${lead.year}`} car={car} year={year} lead={lead} />;
}
