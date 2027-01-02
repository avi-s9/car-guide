import { useCallback, useMemo, useState } from "react";
import { CARS, CLASS_ONE, list as joined, money, nameOf, sticker, withDelivery, type Car } from "../lib/cars";
import { MOST, compareHash } from "../lib/compare";
import { changes, finderHash, reasons, shortlist, summary, type Found } from "../lib/finder";
import { MOST_NEW, lifeStart } from "../lib/life";
import type { Ranked } from "../lib/match";
import { myTaste, tasteFrom } from "../lib/taste";
import { listUrl, track } from "../lib/site";
import { CarShape, paintOf } from "./CarShape";
import { CarSheet } from "./CarSheet";
import { LifeCall } from "./LifeCall";
import { Lot } from "./Lot";
import { Relaxed } from "./Relaxed";

interface Props {
  found: Found;
  onEdit: (step: number) => void;
  onChange: (f: Found) => void;
  onRestart: () => void;
}

const nth = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th");

export function Shortlist({ found, onEdit, onChange, onRestart }: Props) {
  const list = useMemo(() => shortlist(found), [found]);
  const { result, picks, mine, count } = list;
  const loosen = useMemo(() => (count < 5 ? changes(found) : []), [found, count]);
  const ranked = useMemo(() => new Map(result.all.map((r) => [r.car.id, r])), [result]);
  const marks = useMemo(() => new Map([...mine.map((r) => [r.car.id, "You"] as const), ...picks.map((r, i) => [r.car.id, String(i + 1)] as const)]), [mine, picks]);
  const [open, setOpen] = useState<Car | null>(null);
  const [said, setSaid] = useState("");
  const show = useCallback((c: Car) => setOpen(c), []);
  const brands = new Set(picks.map((r) => r.car.make)).size;

  // Room for up to two of their own cars next to our top ones.
  const own = mine.slice(0, 2).map((r) => r.car);
  const lineup = [...picks.slice(0, MOST - own.length).map((r) => r.car), ...own];

  // The simulator holds three, so their own cars go in first and ours fill the rest.
  const living = [...own, ...picks.map((r) => r.car)].slice(0, MOST_NEW);
  const mytaste = myTaste()?.taste.code;
  const people = Math.max(2, list.asked.need.seats);

  const copy = async () => {
    const url = listUrl(finderHash(found));
    track("list_share");
    try { await navigator.clipboard.writeText(url); setSaid("Link copied."); } catch { setSaid(url); }
  };

  const details = (r: Ranked) => {
    const why = reasons(r.car, list.asked);
    return (
      <div className="forcheck">
        {why.good.length > 0 && <div><h4>Why it fits</h4><ul>{why.good.map((x) => <li key={x}>{x}</li>)}</ul></div>}
        {why.check.length > 0 && <div><h4>Worth knowing</h4><ul>{why.check.map((x) => <li key={x}>{x}</li>)}</ul></div>}
      </div>
    );
  };
  const title = (r: Ranked) => (
    <>
      <h3>{nameOf(r.car)}</h3>
      <p className="from">{r.car.delivery == null ? "About " : "From "}{money(r.car.delivery == null ? Math.round(withDelivery(r.car) / 100) * 100 : sticker(r.car))} with delivery. {CLASS_ONE[r.car.cls][0].toUpperCase() + CLASS_ONE[r.car.cls].slice(1)}, up to {r.car.seats} seats.</p>
    </>
  );

  return (
    <main className="short">
      <section className="short-head">
        <h1>{picks.length === 1 ? "One car worth a look" : `${picks.length} cars worth a look`}</h1>
        <p>{count
          ? <>{count} of {CARS.length} new cars fit these answers. {count > picks.length && "These suit them best"}{count > picks.length && (brands === picks.length ? ", one from each brand so you see the range." : ".")}</>
          : "Nothing fits every answer, so these come closest."}</p>
        <ul className="asked" aria-label="Your answers">{summary(found).map((s) => (
          <li key={s.step}><button onClick={() => onEdit(s.step)}><small>{s.label}</small> {s.value}<span className="sr">. Change this answer</span></button></li>))}</ul>
        <Relaxed r={list} />
        <div className="tastebar">{list.asked.taste
          ? <><p><b>{list.asked.taste.feature.title}</b> is breaking the ties: cars that look and feel like the ones wanted at the drive-in move up.</p><button onClick={() => onChange({ ...found, taste: undefined })}>Leave taste out</button></>
          : mytaste ? <><p>Your drive-in taste, <b>{tasteFrom(mytaste)!.feature.title}</b>, is not counted here.</p><button onClick={() => { track("taste_used"); onChange({ ...found, taste: mytaste }); }}>Add my taste</button></>
            : <><p>Nothing here knows what you like the look of yet. React to 24 cars and it will.</p><a href="#drive-in">Go to the drive-in</a></>}</div>
        {living.length > 1 && <p className="ahead">Rather see them in action? <a href={lifeStart(living.map((c) => c.id), people)} onClick={() => track("life_open")}>Drive five years with the {joined(living.map((c) => c.model))}</a></p>}
        {loosen.length > 0 && <div className="loosen">
          <h2>Change one answer to see more</h2>
          <div className="row">{loosen.map((c) => (
            <button key={c.label} className="ghost" onClick={() => onChange(c.found)}>{c.label} ({c.count} {c.count === 1 ? "car" : "cars"})</button>))}</div>
        </div>}
      </section>
      <section className="short-list">
        <ol>{picks.map((r, i) => (
          <li key={r.car.id}>
            <div className="art"><b className="num">{i + 1}</b><CarShape cls={r.car.cls} paint={paintOf(r.car.powers[0])} lit /></div>
            <div>
              {title(r)}
              {details(r)}
              <button className="link" onClick={() => show(r.car)}>Details, sources and dealers</button>
            </div>
          </li>))}</ol>
        {mine.length > 0 && <div className="had">
          <h2>{mine.length === 1 ? "The car" : "The cars"} you already had in mind</h2>
          <ul>{mine.map((r) => {
            const place = result.fits.indexOf(r) + 1;
            return (
              <li key={r.car.id}>
                {title(r)}
                {place
                  ? <><p><strong>Fits.</strong> It ranks {nth(place)} of the {result.fits.length} that do.</p>{details(r)}</>
                  : <><p><strong>Does not fit these answers.</strong></p><ul className="why">{r.out.map((x) => <li key={x}>{x}</li>)}</ul></>}
                <button className="link" onClick={() => show(r.car)}>Details, sources and dealers</button>
              </li>);
          })}</ul>
        </div>}
        {lineup.length > 1 && <div className="lineup">
          <h2>Now put them side by side</h2>
          <p>See what the {joined(lineup.map(nameOf))} would cost you over five years, and which one wins on what matters to you.</p>
          <a className="yellow" href={compareHash(lineup.map((c) => c.id))}>Compare them side by side</a>
        </div>}
        <div className="row short-do">
          <button className="yellow" onClick={copy}>Copy a link to this list</button>
          <button className="ghost" onClick={onRestart}>Start over</button>
        </div>
        <p role="status" className="said">{said}</p>
        <p className="how">Budget, seats, body type, fuel and must-have all-wheel drive are firm limits. After that we rank by what you said matters. Comfort, fun, ruggedness and room are our own judgment, not test results. No brand pays to be here.</p>
      </section>
      <LifeCall cars={living} people={people} title={living.length > 1 ? "Good on paper. How about in year three?" : "Good on paper. Now live with it"} />
      <section className="lotband">
        <div className="lothead">
          <h2>Where they sit among all {CARS.length}</h2>
          <p>Headlights on means it fits. Tap a dark one to see what rules it out.</p>
        </div>
        <Lot ranked={ranked} marks={marks} onOpen={show} />
      </section>
      <section className="bridge fun">
        <div>
          <h2>Done being sensible?</h2>
          <p>The fun quiz gives you a license plate and the car you should never own.</p>
        </div>
        <a className="yellow" href="#quiz" onClick={() => track("quiz_start")}>Which car are you?</a>
      </section>
      {open && <CarSheet key={open.id} car={open} result={result} ranked={ranked.get(open.id)} mine={found.mine[0] ?? null} onClose={() => setOpen(null)} />}
    </main>
  );
}
