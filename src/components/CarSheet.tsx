import { useEffect, useRef } from "react";
import { CLASS_ONE, COMPLAINT_SOURCE, ECO_SOURCES, POWER_NAME, SOURCES, byId, dealerUrl, gripeWords, gripeYears, money, nameOf, type Car } from "../lib/cars";
import { versus, whyNo, whyYes, type Ranked, type Result } from "../lib/match";
import { MOST } from "../lib/compare";
import { togglePick, usePicks } from "../lib/picks";
import { track } from "../lib/site";
import { CarShape, paintOf } from "./CarShape";
import { UsedYears } from "./UsedYears";

const DRIVE = { a: "All-wheel drive standard", o: "All-wheel drive on some versions", n: "Two-wheel drive only" };

export function Facts({ car }: { car: Car }) {
  const src = SOURCES[car.src];
  const economy = [car.mpg && `${car.mpg} mpg combined`, car.range && `${car.range} miles on a charge`].filter(Boolean).join(", ");
  return (
    <dl className="facts">
      <div><dt>Starts at</dt><dd>{money(car.price)}{" "}
        <small>{car.delivery === "inc" ? "with delivery" : car.delivery ? `plus ${money(car.delivery)} delivery` : "delivery charge not published"}</small></dd></div>
      <div><dt>Seats</dt><dd>Up to {car.seats}</dd></div>
      <div><dt>Runs on</dt><dd>{car.powers.map((p) => POWER_NAME[p]).join(", ")}</dd></div>
      <div><dt>Drive</dt><dd>{DRIVE[car.drive]}</dd></div>
      <div><dt>Economy</dt><dd>{economy ? <>{economy} <small>best {car.ecoNote === "awd" ? "all-wheel-drive version" : "rated version"}, {car.ecoYear} model</small></> : "No official rating found"}</dd></div>
      <div><dt>Crash rating</dt><dd>{car.stars ? <>{car.stars} of 5 stars <small>NHTSA overall, {car.starsYear} model</small></> : "No overall rating from NHTSA for this model year"}</dd></div>
      <div><dt>Owner complaints</dt><dd>{car.gripes ? <>{gripeWords(car.gripes)} <small>per car sold, {gripeYears(car.gripes)}{car.gripes.about && `. Most often about ${car.gripes.about}`}</small></> : "No count we trust for this car yet"}</dd></div>
      <p>Price: <a href={src.url} target="_blank" rel="noreferrer">{src.name}</a>, {src.seen}.{" "}
        {car.ecoSrc && <>Economy: {[...car.ecoSrc].map((k, i) => <span key={k}>{i > 0 && " and "}<a href={ECO_SOURCES[k].url} target="_blank" rel="noreferrer">{ECO_SOURCES[k].name}</a></span>)}.{" "}</>}Seats, drive and fuel types are our own reading, so confirm them with the dealer.</p>
      {car.gripes && <p>Owner complaints: <a href={COMPLAINT_SOURCE.url} target="_blank" rel="noreferrer">{COMPLAINT_SOURCE.name}</a>, from reports owners filed with NHTSA. Anyone can file, so it is a clue to reliability and not a repair record.</p>}
    </dl>
  );
}

export function CarSheet({ car, result, ranked, mine, onClose }: { car: Car; result: Result | null; ranked?: Ranked; mine: string | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); track("car_open"); }, []);
  const other = mine && mine !== car.id ? byId.get(mine)! : null;
  const picks = usePicks();
  const picked = picks.includes(car.id);
  const yes = result ? whyYes(car, result.profile) : [];
  return (
    <dialog ref={ref} className="sheet" aria-labelledby="sheet-h" onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <div className="sheet-in">
        <header>
          <CarShape cls={car.cls} paint={paintOf(car.powers[0])} lit={!ranked?.out.length} />
          <div>
            <h2 id="sheet-h">{nameOf(car)}</h2>
            <p>{car.year ? `${car.year} ` : ""}{CLASS_ONE[car.cls]}</p>
          </div>
          <button className="close" onClick={() => ref.current?.close()} aria-label="Close">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </header>
        <p className="line">{car.line}</p>
        {ranked && result && (ranked.out.length > 0
          ? <div className="verdict no"><h3>Lights off, because</h3><ul>{ranked.out.map((x) => <li key={x}>{x}</li>)}</ul></div>
          : <div className="verdict"><h3>{Math.round(ranked.score)} out of 100 for you</h3>
              <ul>{yes.map((x) => <li key={x}>{x}</li>)}{whyNo(car, result.profile).map((x) => <li key={x} className="con">{x}</li>)}</ul></div>)}
        {other && <div className="verdict"><h3>Next to the {nameOf(other)}</h3><ul>{versus(car, other).map((x) => <li key={x.text} className={x.good === false ? "con" : undefined}>{x.text}</li>)}</ul></div>}
        <Facts car={car} />
        <UsedYears car={car} />
        <button className="ghost" aria-pressed={picked} disabled={!picked && picks.length >= MOST} onClick={() => { if (!picked) track("compare_add"); togglePick(car.id); }}>
          {picked ? "Added. Take it out" : picks.length >= MOST ? `Comparing ${MOST} already` : "Add to comparison"}</button>
        <a className="yellow" href={dealerUrl(car)} target="_blank" rel="noreferrer" onClick={() => track("dealer_click", { make: car.make })}>Find a {car.make} dealer near me</a>
      </div>
    </dialog>
  );
}
