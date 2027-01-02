import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { CLASS_NAME, CLASS_ORDER, byId, money, withDelivery, type Car, type CarClass } from "../lib/cars";
import { track } from "../lib/site";
import { leadHash, loadUsed, moodOf, readListing, yearOf, type UsedCar, type UsedFile } from "../lib/used";
import { CarShape } from "./CarShape";
import { CarSheet } from "./CarSheet";
import { MoodKey, YearStrip } from "./YearStrip";

const FEW = 14;
const PARKED: CarClass[] = ["sedan", "csuv", "truck", "small", "suv3", "van", "msuv", "sport", "sedan", "csuv", "small", "truck"];
type Sort = "known" | "best" | "name";

/** Share of a model's years that came out well, for people who have not picked a car. */
const clean = (c: UsedCar) => { const s = c.years.filter((y) => y.i != null); return s.length < 4 || s.length < c.years.length * 0.7 ? -1 : s.filter((y) => moodOf(y.i) === "good").length / c.years.length - s.reduce((a, y) => a + y.i!, 0) / s.length / 1000; };

export function useUsed() {
  const [file, setFile] = useState<UsedFile | null>(null), [lost, setLost] = useState(false);
  const load = useCallback(() => { setLost(false); loadUsed().then(setFile).catch(() => setLost(true)); }, []);
  useEffect(load, [load]);
  return { file, lost, load };
}
export function Waiting({ lost, load }: { lost: boolean; load: () => void }) {
  return lost
    ? <div className="case-wait"><p>The files did not load. Check your connection.</p><button className="yellow" onClick={load}>Try again</button></div>
    : <p className="case-wait" role="status">Pulling the files…</p>;
}

/** Type or paste a listing, and go to its case file. */
function Opener({ file }: { file: UsedFile }) {
  const [text, setText] = useState(""), [tried, setTried] = useState(false), [picked, setPicked] = useState<number | null>(null);
  const got = useMemo(() => readListing(text, file.cars), [text, file]);
  const year = picked ?? got.year;
  const known = got.car && year != null && yearOf(got.car, year);
  const go = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (got.car && known) { track("used_open"); location.hash = leadHash({ id: got.car.id, year: year!, miles: got.miles, price: got.price }); }
  };
  const say = !text.trim() ? "" : !got.car ? "Keep going. We need a make and model." : [got.car.name, year ?? "which year?", got.miles != null && `${got.miles.toLocaleString("en-US")} miles`, got.price != null && money(got.price)].filter(Boolean).join(", ");
  const stuck = !got.car ? "We do not have a file on that one. Try the make and model, such as Honda CR-V." : year == null ? `Pick the year of the ${got.car.name}.` : `We have the ${got.car.name} from ${got.car.years[0].y} to ${got.car.years[got.car.years.length - 1].y}. Pick one.`;
  return (
    <form className="opener" onSubmit={go}>
      <label htmlFor="lead">Paste the listing's title, or type the car</label>
      <div className="row">
        <input id="lead" value={text} list="used-names" autoComplete="off" placeholder="2017 Honda CR-V, 62k miles, $18,500" onChange={(e) => { setText(e.target.value); setPicked(null); setTried(false); }} />
        <button className="yellow">Open the case file</button>
      </div>
      <datalist id="used-names">{file.cars.map((c) => <option key={c.id} value={c.name} />)}</datalist>
      <p className="readout" role="status">{tried && !known ? stuck : say}</p>
      {got.car && !known && <div className="yearpick">{got.car.years.map((y) => <button key={y.y} type="button" aria-pressed={picked === y.y} onClick={() => { track("used_open"); location.hash = leadHash({ id: got.car!.id, year: y.y, miles: got.miles, price: got.price }); }}>{y.y}</button>)}</div>}
    </form>
  );
}

export function Used() {
  const { file, lost, load } = useUsed();
  const [cls, setCls] = useState<CarClass | "all">("csuv"), [sort, setSort] = useState<Sort>("best"), [all, setAll] = useState(false), [find, setFind] = useState("");
  const [open, setOpen] = useState<Car | null>(null);
  const beam = useRef<HTMLElement>(null);
  const rows = useMemo(() => {
    if (!file) return [];
    const q = find.toLowerCase().replace(/[^a-z0-9]/g, "");
    const list = file.cars.filter((c) => (q ? c.name.toLowerCase().replace(/[^a-z0-9]/g, "").includes(q) : cls === "all" || c.cls === cls));
    return sort === "known" ? [...list].sort((a, b) => b.years.reduce((s, y) => s + y.n, 0) - a.years.reduce((s, y) => s + y.n, 0)) : [...list].sort((a, b) => (sort === "best" ? clean(b) - clean(a) : 0) || a.name.localeCompare(b.name));
  }, [file, cls, sort, find]);
  const shown = all || find ? rows : rows.slice(0, FEW);
  return (
    <main className="used">
      <section className="night" ref={beam} onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--x", `${e.clientX - b.left}px`); e.currentTarget.style.setProperty("--y", `${e.clientY - b.top}px`); }}>
        <div className="parked" aria-hidden="true">{PARKED.map((c, i) => <CarShape key={i} cls={c} paint={["#EDE8DA", "#E9563F", "#7CC6F2", "#F3C13A"][i % 4]} />)}</div>
        <div className="night-in">
          <h1>Is that used car a good one?</h1>
          <p>Give us the listing. We open its file: the bad years, the recalls, what owners complain about, what to ask the seller, and what to check when you get there.</p>
          {file ? <Opener file={file} /> : <Waiting lost={lost} load={load} />}
        </div>
      </section>
      {file && <section className="wall">
        <h2>The year matters as much as the car</h2>
        <p>{file.cars.length} models, year by year, shaded by how many complaints owners filed per car sold. Find the quiet years, then shop for those.</p>
        <MoodKey />
        <div className="wall-set">
          <label><span>Type</span><select value={cls} disabled={!!find} onChange={(e) => { setCls(e.target.value as CarClass | "all"); setAll(false); }}>{CLASS_ORDER.map((c) => <option key={c} value={c}>{CLASS_NAME[c]}</option>)}<option value="all">Everything</option></select></label>
          <label><span>Order</span><select value={sort} onChange={(e) => setSort(e.target.value as Sort)}><option value="best">Most good years first</option><option value="known">Most talked about</option><option value="name">A to Z</option></select></label>
          <label className="wall-find"><span>Find a model</span><input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Forester" /></label>
        </div>
        <ul className="rows">{shown.map((c) => {
          const now = c.now ? byId.get(c.now) : undefined;
          return (
            <li key={c.id}>
              <h3>{c.name}{c.covers && <small>Counts cover {c.covers}</small>}</h3>
              <YearStrip car={c} fresh={now && { label: `New, ${money(Math.round(withDelivery(now) / 100) * 100)}`, onClick: () => setOpen(now) }} />
            </li>);
        })}</ul>
        {!rows.length && <p>No file on that one. We cover cars from 2008 to 2025 that sold in large enough numbers to judge.</p>}
        {rows.length > shown.length && <button className="ghost" onClick={() => setAll(true)}>Show all {rows.length}</button>}
        <p className="how">Complaint rates are from <a href="https://lemonindex.com/" target="_blank" rel="noreferrer">The Lemon Index</a> (CC BY 4.0), which divides complaints filed with NHTSA in a car's first three years by cars sold. Anyone can file and nobody checks each one, so treat it as a clue, not a repair record. Years from 2023 on are still filling up.</p>
      </section>}
      {open && <CarSheet key={open.id} car={open} result={null} mine={null} onClose={() => setOpen(null)} />}
    </main>
  );
}
