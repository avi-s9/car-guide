import {
  CARS, CLASS_ONE, POWER_NAME, electricOnly, has, money, nameOf, pumpable, withDelivery,
  type Car, type CarClass, type Power,
} from "./cars.ts";
import { lean, type Taste } from "./taste.ts";
import { QUESTIONS, type Answers } from "./quiz.ts";

export const TRAITS = ["sport", "lux", "rugged", "quirk", "thrift", "space", "compact", "green", "haul"] as const;
export type Trait = (typeof TRAITS)[number];
export type Weights = Record<Trait, number>;

export interface Need {
  budget: number;
  seats: number;
  plug: boolean;
  fuel: "any" | "gas" | "hybrid" | "electric";
  awd: "no" | "nice" | "must";
  /** Extra limits typed on the lot. */
  onlyClasses: CarClass[] | null;
  notClasses: CarClass[];
  notMakes: string[];
  easyEntry: boolean;
  /** Fuel types someone named one by one, unlike the looser `fuel` above. */
  powers: Power[] | null;
}
export interface Profile {
  weights: Weights;
  need: Need;
  /** Crash ratings matter to this person. */
  safe?: boolean;
  /** So does a good record with owners. */
  calm?: boolean;
  /** From the drive-in. Breaks ties between good fits and never rules a car out. */
  taste?: Taste | null;
}

export const zero = (): Weights => Object.fromEntries(TRAITS.map((t) => [t, 0])) as Weights;
export const openNeed = (): Need => ({
  budget: Infinity, seats: 1, plug: true, fuel: "any", awd: "no",
  onlyClasses: null, notClasses: [], notMakes: [], easyEntry: false, powers: null,
});

export function profileFrom(answers: Answers): Profile {
  const weights = zero();
  const need = openNeed();
  QUESTIONS.forEach((q, i) => {
    const o = answers[i] == null ? null : q.options[answers[i]!];
    if (!o) return;
    for (const [t, v] of Object.entries(o.add ?? {})) weights[t as Trait] += v!;
    Object.assign(need, o.need ?? {});
  });
  return { weights, need };
}

const SPACE: Record<CarClass, number> = { small: 1, sedan: 3, sport: 0, csuv: 3, msuv: 4, suv3: 5, van: 5, truck: 2 };
/** Where the class says roomy and the car says otherwise. */
const CRAMPED: Record<string, number> = { "jeep-wrangler": 2, "ford-bronco": 3, "mercedes-benz-g-class": 3, "mitsubishi-outlander": 4, "mitsubishi-outlander-phev": 4, "land-rover-discovery-sport": 3 };
const COMPACT: Record<CarClass, number> = { small: 5, sedan: 3, sport: 4, csuv: 3, msuv: 1, suv3: 0, van: 0, truck: 0 };
const HAUL: Record<CarClass, number> = { small: 0, sedan: 0, sport: 0, csuv: 1, msuv: 2, suv3: 2, van: 3, truck: 5 };

const clamp = (n: number) => Math.max(0, Math.min(5, n));

/** What a car is like, 0 to 5 per trait. Thrift is relative to the rest of the market, not to your budget. */
export function traitsOf(c: Car): Weights {
  const price = withDelivery(c);
  const cheap = clamp(5 - (price - 24000) / 8000);
  const efficient = has(c, "e") ? 5 : has(c, "p") ? 4 : has(c, "h") ? 4 : c.mpg ? clamp((c.mpg - 18) / 4) : 1.5;
  return {
    sport: c.sport, lux: c.lux, rugged: c.rugged, quirk: c.quirk,
    thrift: cheap * 0.75 + efficient * 0.25,
    space: CRAMPED[c.id] ?? SPACE[c.cls], compact: COMPACT[c.cls],
    green: efficient === 5 ? 5 : efficient >= 4 ? 3.5 : efficient * 0.5,
    haul: HAUL[c.cls],
  };
}

const LOW: CarClass[] = ["small", "sedan", "sport"];

/** Every reason this car is out, in plain words. Empty means it is in. */
export function ruledOut(c: Car, n: Need): string[] {
  const out: string[] = [];
  if (withDelivery(c) > n.budget) out.push(`Starts at ${c.delivery == null ? "about " : ""}${money(withDelivery(c))} with delivery, over your ${money(n.budget)}`);
  if (c.seats < n.seats) out.push(`Seats ${c.seats}, you need ${n.seats}`);
  if (!n.plug && electricOnly(c)) out.push("Electric only, and you have nowhere to plug in at home");
  if (n.fuel === "electric" && n.plug && !has(c, "e")) out.push("Still needs a gas station");
  if (n.fuel === "gas" && !pumpable(c)) out.push("Skips the gas station, and you like the snacks");
  if (n.powers && !n.powers.some((x) => has(c, x))) out.push(`Only sold as ${c.powers.map((x) => POWER_NAME[x]).join(" or ")}`);
  if (has(c, "f") && !has(c, "g")) out.push("Runs on hydrogen, which is barely sold anywhere");
  if (n.awd === "must" && c.drive === "n") out.push("No all-wheel drive");
  if (n.onlyClasses && !n.onlyClasses.includes(c.cls)) out.push(`It is a ${CLASS_ONE[c.cls]}`);
  if (n.notClasses.includes(c.cls)) out.push(`You said no ${CLASS_ONE[c.cls]}s`);
  if (n.notMakes.includes(c.make)) out.push(`You said no ${c.make}`);
  if (n.easyEntry && LOW.includes(c.cls)) out.push("Sits low, so it is harder to get in and out of");
  return out;
}

/** 0 to 100. Not rescaled, so a weak best match looks weak. */
export function score(c: Car, p: Profile): number {
  const t = traitsOf(c);
  let got = 0, max = 0;
  for (const k of TRAITS) {
    // Squaring lets what you care about most lead, instead of every car averaging out.
    const w = p.weights[k] ** 1.5;
    got += w * t[k];
    max += w * 5;
  }
  let s = max ? got / max : 0.5;
  if (p.need.fuel === "hybrid") s += has(c, "h") || has(c, "p") ? 0.06 : has(c, "e") && p.need.plug ? 0.02 : -0.05;
  if (p.need.awd === "nice") s += c.drive === "n" ? -0.03 : 0.01;
  // A seat you never use is weight you pay for.
  if (p.need.seats <= 5 && c.seats >= 7) s -= p.weights.space < 5 ? 0.16 : 0.06;
  // Coupes and two-seaters should be asked for, not landed on.
  const asked = p.need.onlyClasses?.includes(c.cls);
  if (!asked && c.cls === "sport" && p.weights.sport < 4) s -= 0.12;
  if (!asked && c.cls === "truck" && p.weights.haul < 2 && p.weights.rugged < 4) s -= 0.12;
  // The listed price is for another version, so this one may cost more than it looks.
  if (p.need.powers && !p.need.powers.includes(c.powers[0])) s -= 0.03;
  if (p.safe) s += c.stars === 5 ? 0.06 : c.stars === 4 ? 0.02 : c.stars ? -0.05 : 0;
  // Complaints are a rough signal, so they nudge the order and never decide it.
  if (p.calm && c.gripes) s += c.gripes.index <= 60 ? 0.06 : c.gripes.index < 80 ? 0.03 : c.gripes.index >= 175 ? -0.06 : c.gripes.index > 120 ? -0.03 : 0;
  if (p.taste) s += lean(c, p.taste);
  // Spending far below what you allowed is fine, but the nicest car you can afford usually isn't the cheapest.
  if (Number.isFinite(p.need.budget)) s -= 0.05 * Math.max(0, 0.55 - withDelivery(c) / p.need.budget) * (p.weights.thrift < 4 ? 1 : 0);
  return Math.round(Math.max(0, Math.min(1, s)) * 1000) / 10;
}

export interface Ranked { car: Car; score: number; out: string[] }
export interface Result {
  profile: Profile;
  /** What had to give for anything to fit, in the order it was dropped. */
  relaxed: ("fuel" | "powers" | "awd" | "plug" | "classes" | "budget")[];
  all: Ranked[];
  fits: Ranked[];
  best: Ranked | null;
  wildcard: Ranked | null;
  never: Ranked;
  blindSpots: Ranked[];
}

const evaluate = (p: Profile) =>
  CARS.map((car) => ({ car, score: score(car, p), out: ruledOut(car, p.need) }))
    .sort((a, b) => b.score - a.score || a.car.price - b.car.price);

/** Small stable number from a profile, so the same answers always give the same result. */
const seed = (p: Profile) => TRAITS.reduce((h, t, i) => (h * 31 + p.weights[t] * (i + 3)) % 9973, p.need.seats);

export function rank(asked: Profile, mineId?: string | null): Result {
  let profile = asked;
  let all = evaluate(profile);
  const relaxed: Result["relaxed"] = [];
  const give: [Result["relaxed"][number], (n: Need) => Need | null][] = [
    ["fuel", (n) => (n.fuel === "electric" || n.fuel === "gas" ? { ...n, fuel: "any" } : null)],
    ["powers", (n) => (n.powers ? { ...n, powers: null } : null)],
    ["awd", (n) => (n.awd === "must" ? { ...n, awd: "nice" } : null)],
    ["plug", (n) => (n.plug ? null : { ...n, plug: true })],
    ["classes", (n) => (n.onlyClasses ? { ...n, onlyClasses: null } : null)],
    // Money goes last, and only as far as the cheapest car that seats everyone.
    ["budget", (n) => {
      const enough = CARS.filter((c) => !ruledOut(c, { ...n, budget: Infinity }).length).map(withDelivery);
      return enough.length ? { ...n, budget: Math.min(...enough) * 1.1 } : null;
    }],
  ];
  for (const [what, loosen] of give) {
    if (all.some((r) => !r.out.length)) break;
    const need = loosen(profile.need);
    if (!need) continue;
    profile = { ...profile, need };
    relaxed.push(what);
    all = evaluate(profile);
  }
  const fits = all.filter((r) => !r.out.length);
  const best = fits[0] ?? null;

  const floor = best ? best.score - 22 : 0;
  const wildcard = best
    ? fits.filter((r) => r.car.make !== best.car.make && r.car.cls !== best.car.cls && !r.car.popular && r.car.id !== mineId && r.score >= floor)
        .sort((a, b) => b.score + b.car.quirk * 3 - (a.score + a.car.quirk * 3))[0]
      ?? fits.find((r) => r.car.make !== best.car.make && !r.car.popular && r.car.id !== mineId) ?? null
    : null;

  const blindSpots: Ranked[] = [];
  const makes = new Set([best?.car.make, wildcard?.car.make, CARS.find((c) => c.id === mineId)?.make]);
  for (const strict of [true, false]) {
    for (const r of fits) {
      if (blindSpots.length === 3) break;
      if (r === best || r === wildcard || r.car.popular || r.car.id === mineId || blindSpots.includes(r)) continue;
      if (strict && makes.has(r.car.make)) continue;
      if (strict && blindSpots.filter((b) => b.car.cls === r.car.cls).length >= 2) continue;
      makes.add(r.car.make);
      blindSpots.push(r);
    }
  }
  // The one you should never own: a car people have heard of, that suits you least.
  const famous = all.filter((r) => r.car.id !== mineId && r !== best && r !== wildcard && !blindSpots.includes(r) && (r.car.popular || r.car.quirk >= 4 || r.car.sport >= 5 || r.car.cls === "van"));
  const worst = famous.slice(-7);
  const never = worst[seed(profile) % worst.length] ?? all[all.length - 1];

  return { profile, relaxed, all, fits, best, wildcard, never, blindSpots };
}

const TRAIT_WHY: Record<Trait, string> = {
  sport: "it is one of the more fun things to drive",
  lux: "it is genuinely nice inside",
  rugged: "it is happy off the pavement",
  quirk: "you will not see three more at the light",
  thrift: "it is cheap to buy and run",
  space: "it swallows people and their stuff",
  compact: "it fits where others give up",
  green: "it goes easier on gas than most",
  haul: "it carries what other cars refuse to",
};
const TRAIT_MISS: Record<Trait, string> = {
  sport: "not much fun in a corner",
  lux: "plain inside for your taste",
  rugged: "happiest on pavement",
  quirk: "you will pass several on the way home",
  thrift: "not a bargain",
  space: "tight on room",
  compact: "a lot of car to park",
  green: "it likes gas",
  haul: "not built for hauling",
};

const topTraits = (p: Profile) => [...TRAITS].filter((t) => p.weights[t] > 0).sort((a, b) => p.weights[b] - p.weights[a]);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function whyYes(c: Car, p: Profile): string[] {
  const t = traitsOf(c);
  return topTraits(p).filter((k) => t[k] >= 3).slice(0, 3).map((k) => cap(TRAIT_WHY[k]));
}
export function whyNo(c: Car, p: Profile): string[] {
  const t = traitsOf(c);
  const miss = topTraits(p).filter((k) => t[k] <= 2).slice(0, 2).map((k) => cap(TRAIT_MISS[k]));
  if (miss.length) return miss;
  if (c.delivery == null) return ["The maker has not published a delivery charge, so ask before you compare prices"];
  const weakest = [...TRAITS].sort((a, b) => t[a] - t[b])[0];
  return [cap(TRAIT_MISS[weakest])];
}

export interface Difference { text: string; good: boolean | null }

/** Plain differences against another car, only from facts we hold, and which way each one cuts. */
export function versus(c: Car, other: Car): Difference[] {
  const out: Difference[] = [];
  const add = (text: string, good: boolean | null) => out.push({ text, good });
  const guess = c.delivery == null || other.delivery == null;
  const d = withDelivery(c) - withDelivery(other);
  const gap = guess ? Math.round(Math.abs(d) / 100) * 100 : Math.abs(d);
  if (gap >= 500) add(`${guess ? "About " : ""}${money(gap)} ${d < 0 ? "less" : "more"} to start than the ${other.model}`, d < 0);
  else add(`About the same starting price as the ${other.model}`, null);
  if (c.seats !== other.seats) add(`Seats ${c.seats} instead of ${other.seats}`, c.seats > other.seats);
  if (c.mpg && other.mpg && Math.abs(c.mpg - other.mpg) >= 2) add(`${c.mpg} mpg against ${other.mpg}`, c.mpg > other.mpg);
  if (c.stars && other.stars && c.stars !== other.stars) add(`${c.stars} crash-test stars against ${other.stars}`, c.stars > other.stars);
  if (c.drive === "a" && other.drive !== "a") add("All-wheel drive comes standard", true);
  if (c.drive === "n" && other.drive !== "n") add("No all-wheel drive option", false);
  const extra = c.powers.filter((x) => !other.powers.includes(x) && x !== "f" && x !== "g");
  if (extra.length) add(`You can get it as ${extra.map((x) => (x === "e" ? "an electric" : `a ${POWER_NAME[x]}`)).join(" or ")}, unlike the ${other.model}`, null);
  return out;
}

export const neverWhy = (c: Car, p: Profile) => {
  const [a] = ruledOut(c, p.need);
  const [m] = whyNo(c, p);
  return a ? `${a}. Also: ${m[0].toLowerCase()}${m.slice(1)}.` : `${m}. You two would not last a month.`;
};
export { nameOf };
