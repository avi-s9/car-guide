import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { CLASS_NAME, CLASS_ORDER, ECO_SOURCES, byId, dealerUrl, money, nameOf, type Car } from "../lib/cars";
import { compareHash } from "../lib/compare";
import { COST_KEYS, COST_NAME, COST_SOURCES, USUAL, burnOf, lossRate, type CostKey, type Kind } from "../lib/costs";
import { ending } from "../lib/ending";
import { EVENTS, eventById, type EventId } from "../lib/events";
import { LIFE_SOURCES, MOST_NEW, NOW_YEAR, YEAR_CHOICES, deal, freshMine, guessMiles, guessWorth, lifeHash, live, readLife, typicalMpg, type Life as Lived, type Mine, type Opened } from "../lib/life";
import { setPicks, usePicks } from "../lib/picks";
import { MATTER, MATTERS, MOST_MATTERS, loadMatters, saveMatters, type Matter } from "../lib/priorities";
import { compareUrl, track } from "../lib/site";
import { CarSheet } from "./CarSheet";
import { AddCar, Cell, NumberBox, Row, Src, cheap, winners } from "./Compare";
import { LEVEL, Mark, Road, type Cue } from "./Road";

const EXAMPLE = ["honda-civic", "tesla-model-y", "kia-carnival"];
const FIRST_LIFE: Lived["events"] = [{ id: "winter", year: 1 }, { id: "baby", year: 2 }, { id: "job", year: 4 }];
/** Five or more already fill most cars, so a baby on top would sink all of them before anyone has played. */
const FULL_LIFE: Lived["events"] = [{ id: "winter", year: 1 }, { id: "trip", year: 2 }, { id: "job", year: 4 }];
const POWERS: [Kind, string][] = [["g", "Gas"], ["h", "Hybrid"], ["e", "Electric"]];

const KEY = "blindspot-mine";
const loadMine = (): Mine | null => {
  // Reads it the way a link is read, so an old or broken copy cannot get in.
  try { const s = localStorage.getItem(KEY); return s ? readLife(s)?.life.mine ?? null : null; } catch { return null; }
};
const saveMine = (l: Lived) => { try { if (l.mine) localStorage.setItem(KEY, lifeHash(l)); else localStorage.removeItem(KEY); } catch { /* private mode */ } };

const Cross = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>;

function MineForm({ mine, onChange, onRemove }: { mine: Mine; onChange: (m: Mine) => void; onRemove: () => void }) {
  // Remounts the number boxes when a new kind or year brings new guesses.
  const [round, setRound] = useState(0);
  const redo = (cls: Mine["cls"], power: Kind, year: number) => {
    onChange({ ...mine, cls, power, year, worth: guessWorth(cls, year), odo: guessMiles(year), mpg: typicalMpg(cls, power) });
    setRound(round + 1);
  };
  return (
    <div className="mineform">
      <div className="mine-top"><h3>The car you own</h3><button className="link" onClick={onRemove}>Take it out</button></div>
      <div className="fields">
        <label>Kind<select value={mine.cls} onChange={(e) => redo(e.target.value as Mine["cls"], mine.power, mine.year)}>{CLASS_ORDER.map((c) => <option key={c} value={c}>{CLASS_NAME[c]}</option>)}</select></label>
        <label>Year<select value={mine.year} onChange={(e) => redo(mine.cls, mine.power, +e.target.value)}>{Array.from({ length: 30 }, (_, i) => NOW_YEAR - i).map((y) => <option key={y}>{y}</option>)}</select></label>
        <label>Runs on<select value={mine.power} onChange={(e) => redo(mine.cls, e.target.value as Kind, mine.year)}>{POWERS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
      </div>
      <div className="fields" key={round}>
        <NumberBox id="own-worth" label="Worth today" unit="$" value={mine.worth} min={0} max={300000} onChange={(worth) => onChange({ ...mine, worth })} />
        <NumberBox id="own-odo" label="Miles on it" unit="miles" value={mine.odo} min={0} max={500000} onChange={(odo) => onChange({ ...mine, odo })} />
        {mine.mpg != null && <NumberBox id="own-mpg" label="What you get" unit="mpg" value={mine.mpg} min={5} max={100} onChange={(mpg) => onChange({ ...mine, mpg })} />}
        <label className="tick"><input type="checkbox" checked={mine.awd} onChange={(e) => onChange({ ...mine, awd: e.target.checked })} />All-wheel drive</label>
      </div>
      <p className="fine">Worth, miles and mpg start as our guess. Yours will be better: <a href="https://www.kbb.com/whats-my-car-worth/" target="_blank" rel="noreferrer">look up its value</a>. We assume it is paid off.</p>
    </div>
  );
}

export function Life({ opened }: { opened: Opened }) {
  const picks = usePicks();
  const [example, setExample] = useState(!opened.whole && !opened.life.cars?.length && !picks.length);
  const [life, setLife] = useState<Lived>(() => {
    const drivable = (ids: string[]) => ids.filter((id) => burnOf(byId.get(id)!)).slice(0, MOST_NEW);
    const base: Lived = { cars: EXAMPLE, mine: null, events: FIRST_LIFE, years: 5, miles: USUAL.miles, people: 2, gas: USUAL.gas, power: USUAL.power, loan: true, plug: true, matters: [] };
    if (opened.whole) return { ...base, mine: null, ...opened.life };
    const cars = opened.life.cars?.length ? opened.life.cars : drivable(picks);
    const people = opened.life.people ?? base.people;
    return { ...base, people, events: people >= 5 ? FULL_LIFE : FIRST_LIFE, cars: cars.length ? cars : EXAMPLE, mine: loadMine(), matters: loadMatters().picked };
  });
  const [cue, setCue] = useState<Cue | null>(null);
  const [open, setOpen] = useState<Car | null>(null);
  const [said, setSaid] = useState("");
  const [hot, setHot] = useState<CostKey | null>(null);
  const wrote = useRef(false);
  useEffect(() => { track("life_open"); }, []);

  const told = useMemo(() => live(life), [life]);
  const end = useMemo(() => ending(told), [told]);
  const { runs, moments } = told;

  const change = (next: Lived, show?: EventId) => {
    setLife(next);
    setSaid("");
    wrote.current = true;
    if (show) setCue((c) => ({ n: (c?.n ?? 0) + 1, index: live(next).moments.findIndex((m) => m.id === show) }));
  };
  // Keeps the address shareable, but only once something here is theirs.
  useEffect(() => { if (wrote.current) history.replaceState(null, "", lifeHash(life)); }, [life]);

  const setCars = (cars: string[]) => { setExample(false); change({ ...life, cars }); };
  const setMine = (mine: Mine | null) => { const next = { ...life, mine }; saveMine(next); change(next); };
  const toggle = (id: EventId) => {
    if (life.events.some((e) => e.id === id)) { change({ ...life, events: life.events.filter((e) => e.id !== id) }); return; }
    track("life_event", { event: id });
    // Next free year, so events do not pile up.
    const free = Array.from({ length: life.years }, (_, i) => i + 1).find((y) => !life.events.some((e) => e.year === y)) ?? Math.ceil(life.years / 2);
    change({ ...life, events: [...life.events, { id, year: id === "winter" && free > 1 && !life.events.length ? 1 : free }] }, id);
  };
  const care = (m: Matter) => {
    const matters = life.matters.includes(m) ? life.matters.filter((x) => x !== m) : [...life.matters, m].slice(-MOST_MATTERS);
    saveMatters(matters, false);
    change({ ...life, matters });
  };
  const shuffle = () => { change({ ...life, events: deal(life.years) }); setCue((c) => ({ n: (c?.n ?? 0) + 1, index: -1 })); };
  const copy = async () => {
    track("life_share");
    const url = compareUrl(lifeHash(life));
    try { await navigator.clipboard.writeText(url); setSaid("Link copied."); } catch { setSaid(url); }
  };
  const verdict = useRef<HTMLElement>(null);
  const finished = useCallback(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    verdict.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "nearest" });
  }, []);

  const totals = runs.map((r) => r.cost.total);
  const bestTotal = winners(totals, true), totalShade = cheap(totals);
  const keys = COST_KEYS.filter((k) => k !== "interest" || life.loan);
  const levelShade = { 2: 0.4, 1: 0, 0: -1 } as const;

  return (
    <main className="cmp life">
      <section className="life-top">
        <h1>Live with it before you buy it</h1>
        <p>Drive the next {life.years} years with {example ? "three example cars" : runs.length === 1 ? "this car" : `these ${runs.length} cars`} side by side. Life happens on the way, and every car has something to say about it.</p>
        <ul className="garage" aria-label="Cars in the drive">
          {life.mine && <li className="yours2">Your car</li>}
          {life.cars.map((id) => <li key={id}>{nameOf(byId.get(id)!)}<button onClick={() => setCars(life.cars.filter((x) => x !== id))} aria-label={`Remove ${nameOf(byId.get(id)!)}`}><Cross /></button></li>)}
          <li className="go"><a href="#garage" onClick={(e) => { e.preventDefault(); document.getElementById("garage")!.scrollIntoView({ block: "start" }); }}>{life.mine ? "Change cars" : "Change cars, or add the one you own"}</a></li>
        </ul>
      </section>

      {runs.length > 0 && <Road told={told} cue={cue} head={end?.head ?? ""} winner={end?.winner ?? null} onFinish={finished} />}

      <section className="events" aria-labelledby="events-h">
        <div className="events-head">
          <h2 id="events-h">What might happen to you?</h2>
          <button className="yellow" onClick={shuffle}>Deal me a random life</button>
        </div>
        <div className="signs">{EVENTS.map((e) => {
          const on = life.events.find((x) => x.id === e.id);
          return (
            <div key={e.id} className={on ? "eventsign on" : "eventsign"}>
              <button aria-pressed={!!on} onClick={() => toggle(e.id)}><b>{e.chip}</b><small>{e.does}</small></button>
              {on && <label><span>When</span><select value={Math.min(on.year, life.years)} onChange={(x) => change({ ...life, events: life.events.map((y) => (y.id === e.id ? { ...y, year: +x.target.value } : y)) }, e.id)}>
                <option value={0}>Already</option>{Array.from({ length: life.years }, (_, i) => <option key={i} value={i + 1}>Year {i + 1}</option>)}</select></label>}
            </div>);
        })}</div>
      </section>

      <section className="cmp-body">
        {end && <section className="ending" ref={verdict}>
          <h2>{end.head}</h2>
          <p aria-live="polite">{end.say}</p>
          {runs.length > 1 && <fieldset className="cmp-care">
            <legend>What matters most to you?</legend>
            {MATTERS.map((m) => <button key={m} aria-pressed={life.matters.includes(m)} onClick={() => care(m)}>{MATTER[m].chip}</button>)}
          </fieldset>}
        </section>}

        {runs.length > 0 && <div role="table" aria-label="How each car did" className="cmp-table" style={{ "--n": runs.length } as CSSProperties}>
          <div role="row" className="cmp-row cmp-cars">
            <div role="columnheader" className="cmp-corner"><span>How each one did</span></div>
            {runs.map((r) => <div role="columnheader" key={r.id}><h3>{r.mine ? "Your" : r.car.make} <b>{r.car.model}</b></h3></div>)}
          </div>
          <Row name={`${life.years} years, all in`} hint="What it costs after you sell it at the end">
            {runs.map((r, i) => <Cell key={r.id} best={bestTotal[i]} shade={totalShade[i]} note={<>{money(r.cost.month)} a month<br />Likely {money(r.span[0])} to {money(r.span[1])}</>}>{money(r.cost.total)}</Cell>)}
          </Row>
          {moments.map((m, i) => (
            <Row key={m.id} name={eventById.get(m.id)!.chip} hint={m.year ? `Year ${m.year}` : "Already true"} className="lived">
              {runs.map((r) => { const j = r.judged[i]; return <Cell key={r.id} shade={levelShade[j.level]} note={j.why}><span className="coped"><b className="whose">{r.short}</b><Mark level={j.level} /><span aria-hidden="true">{LEVEL[j.level]}</span></span></Cell>; })}
            </Row>))}
          {runs.some((r) => r.crammed) && <Row name={`${life.people} people`} hint="From day one">{runs.map((r) => <Cell key={r.id} shade={r.crammed ? -1 : 0}>{r.crammed ? `Seats ${r.car.seats}` : "Everyone fits"}</Cell>)}</Row>}
          <div role="row" className="cmp-split"><h2 role="rowheader">Where the money goes</h2></div>
          {keys.map((k) => {
            const v = runs.map((r) => r.cost.lines[k]), fair = v.map((n, i) => ((k === "insurance" || k === "upkeep") && runs[i].cost.pricey ? null : n));
            const win = winners(fair, true), shade = cheap(fair);
            return (
              <Row key={k} name={COST_NAME[k]} swatch={k} hot={hot === k} onHot={(on) => setHot(on ? k : null)}>
                {runs.map((r, i) => <Cell key={r.id} best={win[i]} shade={shade[i]} note={r.range[k][0] === r.range[k][1] ? null : `${money(r.range[k][0])} to ${money(r.range[k][1])}`}>{money(v[i]!)}</Cell>)}
              </Row>);
          })}
          <Row name="Worth at the end" hint="Typical for its kind">{runs.map((r) => <Cell key={r.id} note={r.mine ? "from what you say it is worth now" : `based on ${lossRate(r.car).of}`}>{money(r.cost.worth)}</Cell>)}</Row>
          <Row name="Next step" className="cmp-next">
            {runs.map((r) => (
              <div role="cell" key={r.id}>{r.mine ? <span>Keep up the oil changes</span> : <>
                <a href={dealerUrl(r.car)} target="_blank" rel="noreferrer" onClick={() => track("dealer_click", { make: r.car.make })}>Find a dealer</a>
                <button className="link" onClick={() => setOpen(r.car)}>Details</button></>}</div>))}
          </Row>
        </div>}

        <div className="garage-set" id="garage">
          <h2>Your cars and your life</h2>
          <div className="cmp-foot">
            <div>{life.cars.length < MOST_NEW
              ? <AddCar taken={life.cars} only={(c) => !!burnOf(c)} onAdd={(id) => setCars([...life.cars, id])} />
              : <><h3>Three new cars is the most</h3><p>{life.cars.map((id) => <button key={id} className="ghost drop" onClick={() => setCars(life.cars.filter((x) => x !== id))}>Remove the {byId.get(id)!.model}</button>)}</p></>}
              {example && <p><button className="link" onClick={() => setCars([])}>Clear the example cars</button></p>}
            </div>
            {life.mine
              ? <MineForm mine={life.mine} onChange={setMine} onRemove={() => setMine(null)} />
              : <div className="mineadd"><h3>Do you even need a new one?</h3><p>Put the car you own in the drive. If keeping it is the smarter move, we will say so.</p><button className="yellow" onClick={() => { track("life_own"); setMine(freshMine()); }}>Add the car I own</button></div>}
          </div>
          <form className="life-set" onSubmit={(e) => e.preventDefault()} aria-label="Your situation">
            <div className="cmp-miles">
              <label htmlFor="life-miles">You drive <b>{life.miles.toLocaleString("en-US")} miles</b> a year</label>
              <input id="life-miles" type="range" min={3000} max={30000} step={1000} value={life.miles} onChange={(e) => change({ ...life, miles: +e.target.value })} />
            </div>
            <label>Keep it for<select value={life.years} onChange={(e) => change({ ...life, years: +e.target.value })}>{YEAR_CHOICES.map((y) => <option key={y} value={y}>{y} years</option>)}</select></label>
            <label>People in it, usually<select value={life.people} onChange={(e) => change({ ...life, people: +e.target.value })}>{[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n}>{n}</option>)}</select></label>
            <NumberBox id="life-gas" label="Gas, regular" unit="$ a gallon" value={life.gas} min={1} max={12} onChange={(gas) => change({ ...life, gas })} />
            <NumberBox id="life-power" label="Electricity" unit="¢ per kWh" value={Math.round(life.power * 100)} min={3} max={100} onChange={(c) => change({ ...life, power: c / 100 })} />
            <label className="cmp-loan"><input type="checkbox" checked={life.plug} onChange={(e) => change({ ...life, plug: e.target.checked })} />I can charge at home</label>
            <label className="cmp-loan"><input type="checkbox" checked={life.loan} onChange={(e) => change({ ...life, loan: e.target.checked })} />I would take a loan</label>
          </form>
        </div>

        <div className="cmp-foot">
          <div className="cmp-share"><h2>Want a second opinion?</h2><p>Send this exact life to somebody. The link holds your cars, events and numbers, including the ones about the car you own.</p>
            <button className="yellow" onClick={copy}>Copy the link</button><p role="status">{said}</p></div>
          {life.cars.length > 1 && <div className="cmp-share"><h2>Just the facts?</h2><p>See the new ones on price, seats, crash ratings and more.</p>
            <a className="yellow" href={compareHash(life.cars)} onClick={() => setPicks(life.cars)}>Compare them side by side</a></div>}
        </div>

        <div className="cmp-how">
          <h2>How sure is this?</h2>
          <p>Good for telling cars apart, not for planning to the dollar. The numbers come from published averages. The ranges around them, and how well a car copes with an event, are our own judgment. The jokes are just jokes.</p>
          <ul>
            <li><strong>Lost value</strong> uses the <Src s={COST_SOURCES.resale} /> for how much each kind of car loses in five years, and the <Src s={LIFE_SOURCES.age} /> for how that spreads across the years and how older cars fade. Extra miles would lower it further, and we do not count that.</li>
            <li><strong>Insurance, upkeep, taxes and interest</strong> start from <Src s={COST_SOURCES.aaa} />. Past 75,000 miles we add the rise in repair costs found by <Src s={LIFE_SOURCES.repairs} />, and cars over five years old get cheaper insurance (<Src s={LIFE_SOURCES.oldInsurance} />). Sales tax lands on day one (<Src s={LIFE_SOURCES.tax} />). Trading in your old car can lower that in many states.</li>
            <li><strong>Fuel</strong> uses the car's official rating where we have one (<Src s={ECO_SOURCES.u} />, or <Src s={ECO_SOURCES.c} />) and AAA averages for its kind where we do not. Gas is from <Src s={COST_SOURCES.gas} />, home electricity from <Src s={COST_SOURCES.power} />, and public fast charging is 54¢ (<Src s={LIFE_SOURCES.charging} />).</li>
            <li><strong>Snowy winters</strong> assume four cold months a year. Gas cars burn about 18% more in them (<Src s={LIFE_SOURCES.coldGas} />), hybrids 30% and electric cars 55% (<Src s={LIFE_SOURCES.coldAaa} />). Tires and storage are not included.</li>
            <li><strong>A teen driver</strong> adds 90% to insurance (<Src s={LIFE_SOURCES.teen} />). Your insurer may differ a lot.</li>
            <li><strong>The miles</strong> added by a new job, a move or a road trip are round numbers we picked. Change your yearly miles if yours are different. We count what an event does to the car, not what the event itself costs. Babies are not included.</li>
          </ul>
        </div>
      </section>
      {open && <CarSheet key={open.id} car={open} result={null} mine={null} onClose={() => setOpen(null)} />}
    </main>
  );
}
