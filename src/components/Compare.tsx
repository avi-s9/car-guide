import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { CARS, CLASS_ONE, COMPLAINT_SOURCE, ECO_SOURCES, POWER_NAME, byId, dealerUrl, gripeWords, gripeYears, money, nameOf, withDelivery, type Car } from "../lib/cars";
import { MOST, compareHash } from "../lib/compare";
import { COST_KEYS, COST_NAME, COST_SOURCES, USUAL, YEARS, costsOf, lossRate, type Assumptions, type CostKey } from "../lib/costs";
import { lifeStart } from "../lib/life";
import { traitsOf } from "../lib/match";
import { MATTER, MATTERS, MOST_MATTERS, claims, headline, loadMatters, saveMatters, shades, type Matter } from "../lib/priorities";
import { setPicks } from "../lib/picks";
import { compareUrl, track } from "../lib/site";
import { CarShape, paintOf } from "./CarShape";
import { CarSheet } from "./CarSheet";

const DRIVE = { a: "All-wheel drive standard", o: "All-wheel drive optional", n: "Two-wheel drive" };
const OWN_FUEL = { exact: "official rating", awd: "all-wheel-drive rating", near: "closest rated version" };
const HINT: Record<CostKey, string> = {
  value: "What you pay, less what it should list for in five years",
  fuel: "Gas or charging at the prices above",
  insurance: "Full coverage, average driver",
  upkeep: "Service, repairs and tires",
  taxes: "Sales tax, title and yearly fees",
  interest: "15% down, five years, average rate",
};
/** "the cheapest to own" becomes "Cheapest to own", as a label. */
const LABEL = (m: Matter) => MATTER[m].top.replace(/^the (.)/, (_, x: string) => x.toUpperCase());
export const Src = ({ s }: { s: { name: string; url: string } }) => <a href={s.url} target="_blank" rel="noreferrer">{s.name}</a>;

export function AddCar({ taken, onAdd, only = () => true }: { taken: string[]; onAdd: (id: string) => void; only?: (c: Car) => boolean }) {
  const [find, setFind] = useState("");
  const words = find.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = words.length ? CARS.filter((c) => !taken.includes(c.id) && only(c) && words.every((w) => nameOf(c).toLowerCase().includes(w))).slice(0, 5) : [];
  return (
    <div className="cmp-add">
      <label htmlFor="cmp-find">{taken.length ? "Add another car" : "Add a car"}</label>
      <input id="cmp-find" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Make or model" autoComplete="off" />
      {hits.length > 0 && <ul>{hits.map((c) => (
        <li key={c.id}><button onClick={() => { onAdd(c.id); setFind(""); }}><span>{nameOf(c)}</span><small>from {money(c.price)}</small></button></li>))}</ul>}
      {words.length > 0 && !hits.length && <p role="status">No new car by that name on our lot.</p>}
    </div>
  );
}

/** A price typed as text, so half-finished numbers do not jump around. */
export function NumberBox({ id, label, value, unit, min, max, onChange }: { id: string; label: string; value: number; unit: string; min: number; max: number; onChange: (n: number) => void }) {
  const [text, setText] = useState(String(value));
  const bad = !(text.trim() !== "" && +text >= min && +text <= max);
  return (
    <div className="cmp-num">
      <label htmlFor={id}>{label}</label>
      <span><input id={id} inputMode="decimal" value={text} aria-invalid={bad} aria-describedby={bad ? id + "-e" : undefined}
        onChange={(e) => { const s = e.target.value; setText(s); if (s.trim() !== "" && +s >= min && +s <= max) onChange(+s); }} />{unit}</span>
      {bad && <small id={id + "-e"}>Between {min} and {max}</small>}
    </div>
  );
}

export function Row({ name, hint, swatch, yours, className = "", hot, onHot, children }: { name: string; hint?: string; swatch?: CostKey; yours?: boolean; className?: string; hot?: boolean; onHot?: (on: boolean) => void; children: ReactNode }) {
  return (
    <div role="row" className={`cmp-row ${className}${hot ? " hot" : ""}`} onPointerEnter={onHot && (() => onHot(true))} onPointerLeave={onHot && (() => onHot(false))}>
      <div role="rowheader">{swatch && <i className={"c-" + swatch} />}<span>{name}{yours && <em className="yours">Matters to you</em>}{hint && <small>{hint}</small>}</span></div>
      {children}
    </div>
  );
}
/** Tint says better or worse, bold says best, and the number is always there, so color never carries it alone. */
export const tint = (n = 0) => (n > 0.6 ? "t-good2" : n > 0.15 ? "t-good" : n < -0.6 ? "t-bad2" : n < -0.15 ? "t-bad" : "");
export const Cell = ({ best, shade, note, children }: { best?: boolean; shade?: number; note?: ReactNode; children: ReactNode }) => (
  <div role="cell" className={`${tint(shade)}${best ? " best" : ""}`}>{children}{best && <span className="sr"> (best here)</span>}{note && <small>{note}</small>}</div>);
/** Which entries are strictly ahead. Nobody wins when everyone ties, or when any figure is missing. */
export const winners = (v: (number | null)[], low = false) => {
  if (v.length < 2 || v.some((n) => n == null)) return v.map(() => false);
  const top = low ? Math.min(...(v as number[])) : Math.max(...(v as number[]));
  return v.every((n) => n === top) ? v.map(() => false) : v.map((n) => n === top);
};
/** Money needs a 40% spread for the strongest shade, scores out of five need three points. */
export const cheap = (v: (number | null)[]) => shades(v, true, (min) => min * 0.4);
const high = (v: (number | null)[]) => shades(v, false, () => 3);
const Dots = ({ n }: { n: number }) => <span className="dots" role="img" aria-label={`${n} of 5`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= n ? "on" : ""} />)}</span>;

export function Compare({ start }: { start: Car[] }) {
  const [ids, setIds] = useState(() => start.map((c) => c.id));
  const [a, setA] = useState<Assumptions>(USUAL);
  const [worth, setWorth] = useState<Record<string, number>>({});
  const [hot, setHot] = useState<CostKey | null>(null);
  const [open, setOpen] = useState<Car | null>(null);
  const [said, setSaid] = useState("");
  const [{ picked, quiz }, setMatters] = useState(loadMatters);
  const care = (m: Matter) => {
    const next = picked.includes(m) ? picked.filter((x) => x !== m) : [...picked, m].slice(-MOST_MATTERS);
    setMatters({ picked: next, quiz: false });
    saveMatters(next, false);
  };
  useEffect(() => { track("compare_open"); }, []);

  const change = (next: string[]) => {
    setIds(next);
    setPicks(next);
    setSaid("");
    // Keeps the address shareable without reloading the page's settings.
    history.replaceState(null, "", compareHash(next));
  };
  const cars = ids.map((id) => byId.get(id)!);
  const costs = cars.map((c) => costsOf(c, a, worth[c.id]));
  const all = cars.map((car, i) => ({ car, cost: costs[i] }));
  const says = headline(all, picked);
  const won = claims(all, picked);
  const most = Math.max(1, ...costs.map((c) => c.total));
  const keys = COST_KEYS.filter((k) => k !== "interest" || a.loan);
  const totals = costs.map((c) => (c.lines.fuel == null ? null : c.total));
  const bestTotal = winners(totals, true), totalShade = cheap(totals);
  const copy = async () => {
    const url = compareUrl(compareHash(ids));
    try { await navigator.clipboard.writeText(url); setSaid("Link copied."); } catch { setSaid(url); }
  };
  const mark = (v: (number | null)[], low = false) => winners(v, low);
  const price = mark(cars.map(withDelivery), true), stars = mark(cars.map((c) => c.stars));
  const grumbles = cars.map((c) => c.gripes?.index ?? null);
  // Same words, same standing: no winner between two cars that read alike.
  const fewest = mark(grumbles, true).map((w, i) => w && cars.every((c, j) => j === i || gripeWords(c.gripes!) !== gripeWords(cars[i].gripes!)));

  return (
    <main className="cmp">
      <section className="cmp-top">
        <h1>{says?.head ?? (cars.length ? "Side by side" : "Compare cars side by side")}</h1>
        <p aria-live="polite">{says?.say ?? "Pick two to four cars and see what each one really costs over five years, not just what is on the sticker."}</p>
        {cars.length > 1 && <fieldset className="cmp-care">
          <legend>What matters most to you?{quiz && picked.length > 0 && <small> We started with your quiz answers.</small>}</legend>
          {MATTERS.map((m) => <button key={m} aria-pressed={picked.includes(m)} onClick={() => care(m)}>{MATTER[m].chip}</button>)}
        </fieldset>}
      </section>

      <section className="cmp-body">
        {cars.length > 0 && <form className="cmp-set" onSubmit={(e) => e.preventDefault()} aria-label="Your situation">
          <div className="cmp-miles">
            <label htmlFor="cmp-miles">You drive <b>{a.miles.toLocaleString("en-US")} miles</b> a year</label>
            <input id="cmp-miles" type="range" min={3000} max={30000} step={1000} value={a.miles} onChange={(e) => setA({ ...a, miles: +e.target.value })} />
          </div>
          <NumberBox id="cmp-gas" label="Gas, regular" unit="$ a gallon" value={a.gas} min={1} max={12} onChange={(gas) => setA((o) => ({ ...o, gas }))} />
          <NumberBox id="cmp-power" label="Electricity" unit="¢ per kWh" value={Math.round(a.power * 100)} min={3} max={100} onChange={(c) => setA((o) => ({ ...o, power: c / 100 }))} />
          <label className="cmp-loan"><input type="checkbox" checked={a.loan} onChange={(e) => setA({ ...a, loan: e.target.checked })} />I would take a loan</label>
        </form>}

        {cars.length > 1 && <p className="cmp-key"><span className="t-good2">Better</span><span className="t-good" /><span /><span className="t-bad" /><span className="t-bad2">Worse</span> Compared with the other cars here. No color means in the middle, too close to matter, or not known.</p>}
        {cars.length > 0 && <div role="table" aria-label="Cars compared" className="cmp-table" style={{ "--n": cars.length } as CSSProperties}>
          <div role="row" className="cmp-row cmp-cars">
            <div role="columnheader" className="cmp-corner"><span>Five years with each</span></div>
            {cars.map((c) => (
              <div role="columnheader" key={c.id}>
                <h2>{c.make} <b>{c.model}</b></h2>
              </div>))}
          </div>
          <div role="row" className="cmp-row cmp-bars">
            <div role="rowheader"><span>Total cost<small>Each block is a cost below</small></span></div>
            {cars.map((c, i) => (
              <div role="cell" key={c.id}>
                <p className="cmp-claim">{won.has(c.id) && LABEL(won.get(c.id)!)}</p>
                <p className={`cmp-total ${tint(totalShade[i])}`}><strong>{costs[i].lines.fuel == null && "Over "}{money(costs[i].total)}</strong> <small>{money(costs[i].month)} a month</small></p>
                <div className="cmp-bar" aria-hidden="true" style={{ height: `${(costs[i].total / most) * 100}%` }}>
                  {[...keys].reverse().map((k) => costs[i].lines[k]! > 0 && (
                    <i key={k} className={`c-${k}${hot && hot !== k ? " dim" : ""}`} style={{ flexGrow: costs[i].lines[k]! }} title={`${COST_NAME[k]}: ${money(costs[i].lines[k]!)}`}
                      onPointerEnter={() => setHot(k)} onPointerLeave={() => setHot(null)} />))}
                </div>
                <div className="cmp-parked"><CarShape cls={c.cls} paint={paintOf(c.powers[0])} lit={bestTotal[i]} /></div>
              </div>))}
          </div>
          {keys.map((k) => {
            const v = costs.map((c) => c.lines[k]);
            // An average cannot make an expensive car the cheapest to insure or fix.
            const fair = v.map((n, i) => ((k === "insurance" || k === "upkeep") && costs[i].pricey ? null : n));
            const win = mark(fair, true), shade = cheap(fair);
            return (
              <Row key={k} name={COST_NAME[k]} hint={HINT[k]} swatch={k} yours={k === "fuel" && picked.includes("fuel")} hot={hot === k} onHot={(on) => setHot(on ? k : null)}>
                {cars.map((c, i) => (
                  <Cell key={c.id} best={win[i]} shade={shade[i]}
                    note={k === "fuel" && v[i] != null ? (costs[i].ownFuel ? OWN_FUEL[c.ecoNote ?? "exact"] : "typical for its kind")
                      : (k === "insurance" || k === "upkeep") && costs[i].pricey ? "likely more at this price" : null}>
                    {v[i] == null ? "Not estimated" : money(v[i]!)}
                  </Cell>))}
              </Row>);
          })}
          <Row name="Worth after five years" hint="Know better? Type your own" className="cmp-worth">
            {cars.map((c, i) => (
              <div role="cell" key={c.id}>
                <span className="cmp-cash">$<input inputMode="numeric" aria-label={`${nameOf(c)} worth after five years, in dollars`} value={costs[i].worth.toLocaleString("en-US")}
                  onChange={(e) => setWorth({ ...worth, [c.id]: Math.min(withDelivery(c), +e.target.value.replace(/\D/g, "")) })} /></span>
                {worth[c.id] == null ? <small>typical for {lossRate(c).of}</small>
                  : <button className="link" onClick={() => setWorth(({ [c.id]: _, ...rest }) => rest)}>Use ours</button>}
              </div>))}
          </Row>

          <div role="row" className="cmp-split"><h2 role="rowheader">The car itself</h2></div>
          <Row name="Price to start" hint="With delivery">
            {cars.map((c, i) => <Cell key={c.id} best={price[i]} shade={cheap(cars.map(withDelivery))[i]} note={c.delivery == null && "delivery not published"}>{c.delivery == null && "About "}{money(withDelivery(c))}</Cell>)}
          </Row>
          <Row name="Kind">{cars.map((c) => <Cell key={c.id}>{CLASS_ONE[c.cls][0].toUpperCase() + CLASS_ONE[c.cls].slice(1)}</Cell>)}</Row>
          <Row name="Seats">{cars.map((c, i) => <Cell key={c.id}>{c.seats}</Cell>)}</Row>
          <Row name="Runs on" hint="Costs above are for the first one">{cars.map((c) => <Cell key={c.id}>{c.powers.map((p) => POWER_NAME[p]).join(", ")}</Cell>)}</Row>
          <Row name="Drive">{cars.map((c) => <Cell key={c.id}>{DRIVE[c.drive]}</Cell>)}</Row>
          <Row name="Crash rating" hint="NHTSA overall" yours={picked.includes("safety")}>{cars.map((c, i) => <Cell key={c.id} best={stars[i]} shade={high(cars.map((x) => x.stars))[i]}>{c.stars ? `${c.stars} of 5 stars` : "Not rated"}</Cell>)}</Row>
          <Row name="Owner complaints" hint="Per car sold, past models" yours={picked.includes("owners")}>{cars.map((c, i) => <Cell key={c.id} best={fewest[i]} shade={shades(grumbles, true, (min) => min)[i]}
            note={c.gripes && <>{c.gripes.about && `Top issue: ${c.gripes.about}. `}{gripeYears(c.gripes)}</>}>{c.gripes ? gripeWords(c.gripes) : "No count we trust"}</Cell>)}</Row>
          {(["room", "comfort", "fun", "rough", "haul"] as const).map((m) => {
            const v = cars.map((c) => Math.round(traitsOf(c)[MATTER[m].trait!]));
            const win = mark(v), shade = high(v);
            return <Row key={m} name={MATTER[m].chip} hint="Our own opinion" yours={picked.includes(m)}>{cars.map((c, i) => <Cell key={c.id} best={win[i]} shade={shade[i]}><Dots n={v[i]} /></Cell>)}</Row>;
          })}
          <Row name="Next step" className="cmp-next">
            {cars.map((c) => (
              <div role="cell" key={c.id}>
                <a href={dealerUrl(c)} target="_blank" rel="noreferrer" onClick={() => track("dealer_click", { make: c.make })}>Find a dealer</a>
                <button className="link" onClick={() => setOpen(c)}>Details</button>
                <button className="link" onClick={() => change(ids.filter((x) => x !== c.id))} aria-label={`Remove ${nameOf(c)}`}>Remove</button>
              </div>))}
          </Row>
        </div>}

        <div className="cmp-foot">
          {ids.length < MOST ? <AddCar taken={ids} onAdd={(id) => change([...ids, id])} /> : <p>Four is the most you can compare. Remove one to add another.</p>}
          {cars.length > 1 && <div className="cmp-share"><h2>Deciding with somebody?</h2><p>Send them this exact lineup.</p>
            <button className="yellow" onClick={copy}>Copy the link</button><p role="status">{said}</p></div>}
          {cars.length > 0 && <div className="cmp-share"><h2>Now live with {cars.length > 1 ? "them" : "it"}</h2><p>Add a baby, a snowy winter or a longer commute, and see which one still suits you in year five.</p>
            <a className="yellow" href={lifeStart(ids)}>Play out five years</a></div>}
        </div>

        {cars.length > 0 && <div className="cmp-how">
          <h2>How sure is this?</h2>
          <p>These are estimates for {YEARS} years, good for telling cars apart and not for planning to the dollar. They cover the cheapest version of each car.</p>
          <ul>
            <li><strong>Lost value</strong> uses averages for each kind of car from the <Src s={COST_SOURCES.resale} />, based on what five-year-old cars are listed for. Single models can do much better or worse, luxury cars usually do worse, and a trade-in pays less.</li>
            <li><strong>Fuel</strong> {costs.every((c) => c.ownFuel) ? "uses each car's official rating" : <>uses the car's official rating where we have it, and otherwise what <Src s={COST_SOURCES.aaa} /> found for that kind of car</>}. Ratings are <Src s={ECO_SOURCES.u} />, and <Src s={ECO_SOURCES.c} /> for gas cars and hybrids, because the EPA's own mileage site is down. Where only the all-wheel-drive version is rated, the two-wheel-drive one you see priced usually costs a little less to fuel. Gas starts at the national average (<Src s={COST_SOURCES.gas} />) and so does electricity (<Src s={COST_SOURCES.power} />). Public fast charging costs more than charging at home.</li>
            <li><strong>Insurance, upkeep, taxes and interest</strong> are averages from <Src s={COST_SOURCES.aaa} />. It has no group for sports cars or minivans, so those borrow from sedans and larger SUVs. Your age, record and state can change insurance a lot, so get a quote.</li>
            <li><strong>Owner complaints</strong> come from <Src s={COMPLAINT_SOURCE} /> (<a href={COMPLAINT_SOURCE.license} target="_blank" rel="noreferrer">CC BY 4.0</a>), which divides complaints filed with NHTSA by cars sold. We pooled the model years shown and rounded to plain words. Anyone can file one and NHTSA does not confirm each one, so a cracked windshield counts as much as a failed engine. A redesigned car may do better or worse. For repair surveys, see <a href="https://www.consumerreports.org/cars/" target="_blank" rel="noreferrer">Consumer Reports</a> (needs a subscription) or <a href="https://www.jdpower.com/cars" target="_blank" rel="noreferrer">J.D. Power</a>.</li>
          </ul>
        </div>}
      </section>
      {open && <CarSheet key={open.id} car={open} result={null} mine={null} onClose={() => setOpen(null)} />}
    </main>
  );
}
