import { CARS, CLASS_ONE, byId, nameOf, withDelivery, type Car, type CarClass } from "./cars.ts";
import { INTEREST, TAXES, USUAL, burnOf, hundred, isPricey, kindOf, lossRate, typicalFor, type CostKey, type Costs, type Kind } from "./costs.ts";
import { EVENTS, eventById, type EventId, type Judged } from "./events.ts";
import { MATTERS, MOST_MATTERS, type Matter } from "./priorities.ts";

/** The life simulator: a few cars, one life, and what each car costs and copes with along the way. */

export const LIFE_SOURCES = {
  age: { name: "US Bureau of Labor Statistics", url: "https://www.bls.gov/opub/mlr/2024/highcharts/data/autos-chart-1.stm" },
  repairs: { name: "Consumer Reports, 2020", url: "https://advocacy.consumerreports.org/wp-content/uploads/2020/09/Maintenance-Cost-White-Paper-9.24.20.pdf" },
  tax: { name: "Tax Foundation, 2026", url: "https://taxfoundation.org/data/all/state/2026-sales-tax-rates-midyear/" },
  oldInsurance: { name: "Insure.com, 2025", url: "https://www.insure.com/car-insurance/10-year-old-used-car-insurance-cost/" },
  teen: { name: "Insurify, 2025", url: "https://insurify.com/car-insurance/insights/teen-auto-insurance-costs/" },
  charging: { name: "Paren, third quarter of 2026", url: "https://evchargingstations.com/chargingnews/paren-q3-2026-fast-charging/" },
  coldGas: { name: "FuelEconomy.gov", url: "https://fueleconomy.gov/FEG/coldweather.shtml" },
  coldAaa: { name: "AAA, 2026", url: "https://newsroom.aaa.com/wp-content/uploads/2026/04/Fact-Sheet-EV-vs-Hybrid-Temperature-Range_.pdf" },
};

export const NOW_YEAR = 2026;
export const MOST_NEW = 3;
export const YEAR_CHOICES = [3, 4, 5, 6, 7, 8];

/** The car someone already owns, as far as they have told us. */
export interface Mine {
  cls: CarClass;
  power: Kind;
  year: number;
  /** What it would sell for today. */
  worth: number;
  /** Miles on it. */
  odo: number;
  /** Null for electric. */
  mpg: number | null;
  awd: boolean;
}
export interface Planned { id: EventId; /** 0 is already true, otherwise which year it happens. */ year: number }
export interface Life {
  cars: string[];
  mine: Mine | null;
  events: Planned[];
  years: number;
  miles: number;
  people: number;
  gas: number;
  power: number;
  loan: boolean;
  /** Can charge at home. */
  plug: boolean;
  matters: Matter[];
}

/* ---------- The car you own ---------- */

const SEATS: Record<CarClass, number> = { small: 5, sedan: 5, sport: 4, csuv: 5, msuv: 5, suv3: 7, van: 8, truck: 5 };
const RUGGED: Record<CarClass, number> = { small: 0, sedan: 0, sport: 0, csuv: 1, msuv: 2, suv3: 2, van: 0, truck: 3 };
/** Share of value an average car loses in each year of its life, from age 0. BLS. */
const FADE = [0.239, 0.113, 0.108, 0.14, 0.137, 0.131, 0.114, 0.087, 0.099, 0.069, 0.049];
const FADE_OLD = 0.103;
const fadeAt = (age: number) => FADE[Math.floor(age)] ?? FADE_OLD;

/** Stands in for a car we do not have on the lot, so the same rules can judge it. */
export function asCar(m: Mine): Car {
  return {
    id: "mine", make: "Your", model: CLASS_ONE[m.cls], year: m.year, cls: m.cls, powers: [m.power], price: m.worth, delivery: "inc", src: "c",
    seats: SEATS[m.cls], drive: m.awd ? "a" : "n", sport: m.cls === "sport" ? 4 : 1, lux: 2, rugged: Math.min(5, RUGGED[m.cls] + (m.awd ? 1 : 0)), quirk: 1, boxy: 2, loud: 2, retro: 2, line: "",
    mpg: m.mpg, range: null, ecoYear: null, ecoSrc: null, ecoNote: null, pricedMpg: m.mpg, pricedKwh: null, fuel: "r", stars: null, starsYear: null, popular: false, gripes: null,
  };
}
export const typicalMpg = (cls: CarClass, power: Kind) => {
  const t = typicalFor(asCar({ cls, power, year: 2020, worth: 1, odo: 0, mpg: null, awd: false }));
  return t.mpg ? Math.round(t.mpg) : null;
};
/** A rough guess to start from: a middling new one, aged. The page asks people to replace it. */
export function guessWorth(cls: CarClass, year: number): number {
  const prices = CARS.filter((c) => c.cls === cls && !isPricey(c)).map(withDelivery).sort((a, b) => a - b);
  let v = prices[Math.floor(prices.length / 2)];
  // New cars were cheaper back then too, so take off about 2.5% a year for that.
  for (let a = 0; a < NOW_YEAR - year; a++) v *= (1 - fadeAt(a)) * 0.975;
  return Math.max(1500, Math.round(v / 500) * 500);
}
export const guessMiles = (year: number) => Math.max(5000, (NOW_YEAR - year) * 12000);
export const freshMine = (cls: CarClass = "sedan", power: Kind = "g", year = 2016): Mine =>
  ({ cls, power, year, worth: guessWorth(cls, year), odo: guessMiles(year), mpg: typicalMpg(cls, power), awd: false });

/* ---------- Costs, month by month ---------- */

/** How far along a car's five-year loss of value it is after each year. The shape is from BLS, the size from iSeeCars. */
const SHAPE = (() => {
  const steps = FADE.slice(0, 8).map((f) => -Math.log(1 - f));
  const five = steps.slice(0, 5).reduce((a, b) => a + b, 0);
  let sum = 0;
  return [0, ...steps.map((s) => (sum += s) / five)];
})();
const shapeAt = (years: number) => {
  const i = Math.min(SHAPE.length - 2, Math.floor(years));
  return SHAPE[i] + (SHAPE[i + 1] - SHAPE[i]) * (years - i);
};
/** Extra dollars a mile once the odometer passes 75,000 and 100,000, over what AAA's first five years already include. */
const WEAR: Record<Kind, [number, number]> = { g: [0.021, 0.04], h: [0.007, 0.009], e: [0.011, 0.026] };
const wear = (k: Kind, odo: number) => (odo > 100000 ? WEAR[k][1] : odo > 75000 ? WEAR[k][0] : 0);
/** Full coverage runs about 16% less on a ten-year-old car than on a five-year-old one. */
const insuranceAt = (age: number) => 1 - 0.16 * Math.max(0, Math.min(1, (age - 5) / 5));
const SALES_TAX = 0.0753;
const YEARLY_FEES = (TAXES - SALES_TAX) / 5;
const AVERAGE_PRICE = 39376;
/** Share of a five-year loan's interest paid after each month. */
const INTEREST_BY = (() => {
  const r = 0.07 / 12, pay = r / (1 - (1 + r) ** -60);
  let left = 1, sum = 0;
  const out = [0];
  for (let i = 0; i < 60; i++) { const n = left * r; sum += n; left -= pay - n; out.push(sum); }
  return out.map((x) => x / sum);
})();
export const PUBLIC_POWER = 0.54;
export const GAS_JUMP = 1.5;
/** A third of the year is cold, and this is how much more each kind burns in it. */
const COLD = { gas: 1 + (1 / 0.85 - 1) / 3, hybrid: 1 + (1 / 0.772 - 1) / 3, power: 1 + (1 / 0.644 - 1) / 3 };

/** The conditions a car is living under at some moment. */
export interface Scene { miles: number; people: number; plug: boolean; gas: number; cold: boolean; teen: boolean; place: "town" | "city" | "country" }

export interface Contender { id: string; name: string; short: string; car: Car; mine: Mine | null }
export const contendersOf = (l: Life): Contender[] => [
  ...(l.mine ? [{ id: "mine", name: "Your car", short: "Your car", car: asCar(l.mine), mine: l.mine }] : []),
  ...l.cars.map((id) => { const car = byId.get(id)!; return { id, name: nameOf(car), short: car.model, car, mine: null }; }),
];

const fuelMile = (c: Contender, s: Scene, power: number) => {
  const { grade, ...burn } = burnOf(c.car)!;
  let { gal, kwh } = burn;
  // Nowhere to plug in means a plug-in hybrid just runs on gas.
  if (c.car.powers[0] === "p" && kwh && !s.plug) { gal *= 2; kwh = 0; }
  if (s.cold) { gal *= kindOf(c.car) === "g" ? COLD.gas : COLD.hybrid; kwh *= COLD.power; }
  return gal * (s.gas + grade) + kwh * (s.plug ? power : PUBLIC_POWER);
};
/** Fuel, insurance and upkeep for a year under these conditions. */
const yearly = (c: Contender, s: Scene, l: Life, age: number, odo: number) => {
  const t = typicalFor(c.car);
  return {
    fuel: fuelMile(c, s, l.power) * s.miles,
    insurance: t.insurance * insuranceAt(age) * (s.teen ? 1.9 : 1),
    upkeep: (t.upkeep + wear(kindOf(c.car), odo)) * s.miles,
  };
};

export interface Moment { id: EventId; year: number; /** Months from the start. */ month: number; before: Scene; after: Scene }

/** Puts the events in order. Several in one year are spread across it. */
export function moments(l: Life): Moment[] {
  const order = (id: EventId) => EVENTS.findIndex((e) => e.id === id);
  const list = l.events.map((e) => ({ ...e, year: Math.min(e.year, l.years) })).sort((a, b) => a.year - b.year || order(a.id) - order(b.id));
  let scene: Scene = { miles: l.miles, people: l.people, plug: l.plug, gas: l.gas, cold: false, teen: false, place: "town" };
  return list.map((e) => {
    const same = list.filter((x) => x.year === e.year);
    const month = e.year ? (e.year - 1) * 12 + Math.round(((same.indexOf(e) + 1) * 12) / (same.length + 1)) : 0;
    const before = scene;
    scene = { ...scene, ...eventById.get(e.id)!.change?.(scene) };
    return { ...e, month, before, after: scene };
  });
}

export interface Run extends Contender {
  cost: Costs;
  /** What it cost by the end of each month, if sold right then. */
  path: number[];
  range: Record<CostKey, [number, number]>;
  span: [number, number];
  /** One per moment, same order. */
  judged: Judged[];
  /** Cannot even carry everyone on day one. */
  crammed: boolean;
}
export interface Told { life: Life; moments: Moment[]; runs: Run[] }

export function live(l: Life): Told {
  const when = moments(l);
  return { life: l, moments: when, runs: contendersOf(l).map((c) => run(c, l, when)) };
}

function run(c: Contender, l: Life, when: Moment[]): Run {
  const months = l.years * 12, k = kindOf(c.car), paid = c.mine ? c.mine.worth : withDelivery(c.car);
  const startAge = c.mine ? Math.max(0, NOW_YEAR - c.mine.year) : 0;
  let odo = c.mine?.odo ?? 0, worth = c.mine ? c.mine.worth : c.car.price;
  const start: Scene = when[0]?.before ?? { miles: l.miles, people: l.people, plug: l.plug, gas: l.gas, cold: false, teen: false, place: "town" };
  const sum: Record<CostKey, number> = { value: paid - worth, fuel: 0, insurance: 0, upkeep: 0, taxes: c.mine ? 0 : paid * SALES_TAX, interest: 0 };
  const total = () => Object.values(sum).reduce((a, b) => a + b, 0);
  const path = [total()];
  const judged: Judged[] = [];
  const meet = (m: number) => when.filter((w) => w.month === m).forEach((w) => {
    const age = startAge + m / 12;
    const spend = (s: Scene) => Object.values(yearly(c, s, l, age, odo)).reduce((a, b) => a + b, 0);
    const trip = w.id === "trip" ? tripCost(c, w.after, l, odo) : null;
    if (trip) { sum.fuel += trip.fuel; sum.upkeep += trip.upkeep; odo += TRIP; }
    const extra = trip ? trip.fuel + trip.upkeep : spend(w.after) - spend(w.before);
    judged.push({ ...eventById.get(w.id)!.judge({ car: c.car, mine: !!c.mine, scene: w.after, fuelMile: fuelMile(c, w.after, l.power), extra }), extra: Math.round(extra / 10) * 10 });
  });
  meet(0);
  for (let m = 1; m <= months; m++) {
    const scene = [...when].reverse().find((w) => w.month < m)?.after ?? start;
    const y = yearly(c, scene, l, startAge + m / 12, odo);
    sum.fuel += y.fuel / 12; sum.insurance += y.insurance / 12; sum.upkeep += y.upkeep / 12;
    odo += scene.miles / 12;
    worth = c.mine ? worth * (1 - fadeAt(startAge + (m - 1) / 12)) ** (1 / 12) : c.car.price * (1 - lossRate(c.car).rate) ** shapeAt(m / 12);
    sum.value = paid - worth;
    sum.taxes += (YEARLY_FEES * (c.mine ? AVERAGE_PRICE : paid)) / 12;
    if (l.loan && !c.mine) sum.interest = paid * INTEREST * INTEREST_BY[Math.min(60, m)];
    meet(m);
    path.push(total());
  }
  const lines = Object.fromEntries(Object.entries(sum).map(([key, n]) => [key, hundred(n)])) as Record<CostKey, number>;
  lines.value = hundred(paid - hundred(worth));
  const all = Object.values(lines).reduce((a, b) => a + b, 0);
  const burn = burnOf(c.car)!;
  // How far off each figure could fairly be. Our own allowance, wider where we know less.
  const give: Record<CostKey, [number, number]> = {
    value: c.mine ? [lines.value * 0.4, lines.value * 0.4] : [c.car.price * 0.09, c.car.price * 0.09],
    fuel: burn.own ? [lines.fuel * 0.07, lines.fuel * 0.07] : [lines.fuel * 0.15, lines.fuel * 0.15],
    insurance: [lines.insurance * 0.25, lines.insurance * 0.25],
    // Old cars go years with nothing, then need a transmission.
    upkeep: [lines.upkeep * 0.25, lines.upkeep * (startAge >= 6 ? 0.6 : 0.25)],
    taxes: [lines.taxes * 0.2, lines.taxes * 0.2],
    interest: [lines.interest * 0.25, lines.interest * 0.25],
  };
  const keys = Object.keys(lines) as CostKey[];
  // The misses will not all fall the same way, so they are combined rather than added up.
  const miss = (i: 0 | 1) => Math.sqrt(keys.reduce((a, key) => a + give[key][i] ** 2, 0));
  const scale = all / path[months];
  return {
    ...c, judged, crammed: c.car.seats < l.people,
    // Rounding should not make the last mile disagree with the table.
    path: path.map((p, i) => p * (1 + (scale - 1) * (i / months))),
    cost: { lines, total: all, month: Math.round(all / months / 5) * 5, worth: hundred(worth), ownFuel: burn.own, pricey: !c.mine && isPricey(c.car) },
    range: Object.fromEntries(keys.map((key) => [key, [Math.max(0, hundred(lines[key] - give[key][0])), hundred(lines[key] + give[key][1])]])) as Run["range"],
    span: [hundred(all - miss(0)), hundred(all + miss(1))],
  };
}

export const TRIP = 3000;
/** One long drive. Electric cars pay public prices for nearly all of it. */
function tripCost(c: Contender, s: Scene, l: Life, odo: number) {
  const away = { ...s, plug: false, cold: false };
  return { fuel: fuelMile(c, away, l.power) * TRIP, upkeep: (typicalFor(c.car).upkeep + wear(kindOf(c.car), odo)) * TRIP };
}

/* ---------- Links ---------- */

const EVENT_YEARS = /^([a-z]+)\.(\d)$/;
/** A few cars to begin with, and how many people ride along when a quiz already asked. */
export const lifeStart = (ids: string[] = [], people?: number) => "#life" + (ids.length ? `?cars=${ids.slice(0, MOST_NEW).join(",")}${people ? `&people=${people}` : ""}` : "");
export function lifeHash(l: Life): string {
  const parts = [`cars=${l.cars.join(",")}`, `is=${l.events.map((e) => `${e.id}.${e.year}`).join(",")}`, `years=${l.years}`, `miles=${l.miles}`, `people=${l.people}`];
  if (l.gas !== USUAL.gas) parts.push(`gas=${l.gas}`);
  if (l.power !== USUAL.power) parts.push(`power=${l.power}`);
  if (!l.loan) parts.push("cash=1");
  if (!l.plug) parts.push("noplug=1");
  if (l.matters.length) parts.push(`for=${l.matters.join(",")}`);
  if (l.mine) { const m = l.mine; parts.push(`own=${[m.cls, m.power, m.year, m.worth, m.odo, m.mpg ?? 0, m.awd ? 1 : 0].join("_")}`); }
  return "#life?" + parts.join("&");
}

const within = (v: string | null, lo: number, hi: number, or: number) => { const n = v == null || v === "" ? NaN : +v; return Number.isFinite(n) && n >= lo && n <= hi ? n : or; };
const CLASSES = Object.keys(SEATS) as CarClass[];

export interface Opened { life: Partial<Life>; /** A whole saved life, rather than just a few cars to start with. */ whole: boolean }
export function readLife(hash: string): Opened | null {
  let h = hash;
  try { h = decodeURIComponent(hash); } catch { /* a broken link still opens */ }
  if (!/^#life(\?|$)/.test(h)) return null;
  const q = new URLSearchParams(h.slice(6));
  const ids = [...new Set((q.get("cars") ?? "").split(","))].filter((id) => byId.has(id) && burnOf(byId.get(id)!)).slice(0, MOST_NEW);
  if (!q.has("years")) return { life: { cars: ids, ...(q.has("people") ? { people: Math.round(within(q.get("people"), 1, 8, 2)) } : {}) }, whole: false };
  const seen = new Set<string>();
  const events = (q.get("is") ?? "").split(",").flatMap((x) => {
    const m = x.match(EVENT_YEARS);
    return m && eventById.has(m[1] as EventId) && +m[2] <= 8 && !seen.has(m[1]) && seen.add(m[1]) ? [{ id: m[1] as EventId, year: +m[2] }] : [];
  });
  const o = (q.get("own") ?? "").split("_");
  const kind = o[1] as Kind;
  const mine: Mine | null = CLASSES.includes(o[0] as CarClass) && ["g", "h", "e"].includes(kind)
    ? { cls: o[0] as CarClass, power: kind, year: Math.round(within(o[2], 1980, NOW_YEAR + 1, 2016)), worth: within(o[3], 0, 300000, 8000), odo: within(o[4], 0, 500000, 100000), mpg: kind === "e" ? null : within(o[5], 5, 100, typicalMpg(o[0] as CarClass, kind)!), awd: o[6] === "1" }
    : null;
  return {
    whole: true,
    life: {
      cars: ids, mine, events,
      years: Math.round(within(q.get("years"), 3, 8, 5)), miles: within(q.get("miles"), 3000, 30000, USUAL.miles), people: Math.round(within(q.get("people"), 1, 8, 2)),
      gas: within(q.get("gas"), 1, 12, USUAL.gas), power: within(q.get("power"), 0.03, 1, USUAL.power), loan: !q.has("cash"), plug: !q.has("noplug"),
      matters: (q.get("for") ?? "").split(",").filter((m): m is Matter => (MATTERS as readonly string[]).includes(m)).slice(0, MOST_MATTERS),
    },
  };
}

/** A random life: three or four things, never both a longer commute and no commute. */
export function deal(years: number, rnd: () => number = Math.random): Planned[] {
  const pool = [...EVENTS].map((e) => ({ id: e.id, r: rnd() })).sort((a, b) => a.r - b.r).map((e) => e.id);
  const out: EventId[] = [];
  for (const id of pool) {
    if (out.length >= 3 + Math.floor(rnd() * 2)) break;
    if ((id === "home" && out.includes("job")) || (id === "job" && out.includes("home")) || (id === "city" && out.includes("country")) || (id === "country" && out.includes("city"))) continue;
    out.push(id);
  }
  return out.map((id) => ({ id, year: 1 + Math.floor(rnd() * years) })).sort((a, b) => a.year - b.year);
}
