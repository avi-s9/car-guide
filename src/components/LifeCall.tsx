import { useMemo } from "react";
import { list, nameOf, type Car } from "../lib/cars";
import { burnOf, USUAL } from "../lib/costs";
import { eventById } from "../lib/events";
import { MOST_NEW, lifeStart, live } from "../lib/life";
import { track } from "../lib/site";
import { CarShape, paintOf } from "./CarShape";

/** The way from a quiz result into the life simulator: these exact cars, already reacting to something. */
export function LifeCall({ cars, people, title }: { cars: Car[]; people: number; title: string }) {
  const going = useMemo(() => cars.filter((c) => burnOf(c)).slice(0, MOST_NEW), [cars]);
  const told = useMemo(() => live({ cars: going.map((c) => c.id), mine: null, events: [{ id: people >= 5 ? "winter" : "baby", year: 2 }], years: 5, miles: USUAL.miles, people, gas: USUAL.gas, power: USUAL.power, loan: true, plug: true, matters: [] }), [going, people]);
  if (!going.length) return null;
  return (
    <section className="lifecall">
      <div className="lifecall-say">
        <h2>{title}</h2>
        <p>Play out the next five years with the {list(going.map(nameOf))}. Throw in a baby, a blizzard or a longer commute, see what each one costs, and find out which still suits you at the end.</p>
        <a className="yellow" href={lifeStart(going.map((c) => c.id), people)} onClick={() => track("life_open")}>Drive five years with {going.length > 1 ? "them" : "it"}</a>
      </div>
      <div className="lifecall-road" aria-hidden="true">
        <p className="lifecall-sign"><small>Year 2</small> {eventById.get(told.moments[0].id)!.sign}</p>
        {told.runs.map((r) => (
          <div className="lifecall-lane" key={r.id}>
            <CarShape cls={r.car.cls} paint={paintOf(r.car.powers[0])} lit />
            <p><b>{r.short}</b><span className={`bubble b${r.judged[0].level}`}>{r.judged[0].says}</span></p>
          </div>))}
      </div>
    </section>
  );
}
