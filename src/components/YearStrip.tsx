import type { CSSProperties } from "react";
import { MOOD_KEY, leadHash, moodOf, type Mood, type UsedCar } from "../lib/used";

const say = (c: UsedCar, y: number, i: number | null) => `${y} ${c.name}: ${i == null ? "no fair count" : `${i}, where 100 is average`}`;

/** Every year of one car, shaded by how much its owners complain. Each opens its case file. */
export function YearStrip({ car, at, fresh }: { car: UsedCar; at?: number; fresh?: { label: string; onClick: () => void } }) {
  return (
    <ul className="strip">
      {car.years.map((x) => (
        <li key={x.y} style={{ "--c": x.y - 2007 } as CSSProperties}><a className={`yr m-${moodOf(x.i)}`} aria-current={x.y === at ? "page" : undefined} aria-label={say(car, x.y, x.i)} title={say(car, x.y, x.i)} href={leadHash({ id: car.id, year: x.y, miles: null, price: null })}>{String(x.y).slice(2)}</a></li>))}
      {fresh && <li className="fresh"><button className="yr" onClick={fresh.onClick}>{fresh.label}</button></li>}
    </ul>
  );
}
export function MoodKey() {
  return <p className="moodkey">{(Object.keys(MOOD_KEY) as Mood[]).map((m) => <span key={m}><i className={`m-${m}`} />{MOOD_KEY[m]}</span>)}</p>;
}
