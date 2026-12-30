import { nameOf, type Car } from "./cars.ts";
import { YEARS, type Costs } from "./costs.ts";
import { traitsOf, type Trait, type Weights } from "./match.ts";

/** What someone can say matters most when comparing. The headline answers whatever they pick. */
export const MATTERS = ["cost", "safety", "owners", "fun", "comfort", "room", "fuel", "rough", "haul"] as const;
export type Matter = (typeof MATTERS)[number];
export const MOST_MATTERS = 3;

interface Info {
  chip: string;
  /** Reads after "For". */
  noun: string;
  /** Reads after "is" or stands alone as a label. */
  top: string;
  trait?: Trait;
}
export const MATTER: Record<Matter, Info> = {
  cost: { chip: "Total cost", noun: "total cost", top: "the cheapest to own" },
  safety: { chip: "Crash safety", noun: "crash safety", top: "the best rated in crash tests" },
  owners: { chip: "Fewer complaints", noun: "fewer owner complaints", top: "the least complained about" },
  comfort: { chip: "Comfort", noun: "comfort", top: "the nicest inside", trait: "lux" },
  room: { chip: "Room", noun: "room", top: "the roomiest", trait: "space" },
  fun: { chip: "Fun to drive", noun: "fun", top: "the most fun to drive", trait: "sport" },
  fuel: { chip: "Less fuel", noun: "saving fuel", top: "the cheapest to fuel" },
  rough: { chip: "Rough roads", noun: "rough roads", top: "the most at home off the pavement", trait: "rugged" },
  haul: { chip: "Hauling", noun: "hauling", top: "the best at hauling", trait: "haul" },
};

/** Traits the quizzes measure, as things that can matter here. The rest have no row to point at. */
const FROM: Partial<Record<Trait, Matter>> = { thrift: "cost", lux: "comfort", space: "room", sport: "fun", rugged: "rough", green: "fuel", haul: "haul" };
/** The strongest one or two things a set of quiz answers says. */
export function mattersFrom(weights: Weights, safe = false, calm = false): Matter[] {
  const said = (Object.keys(FROM) as Trait[]).filter((t) => weights[t] >= 4).sort((a, b) => weights[b] - weights[a]);
  const strong = said.filter((t) => weights[t] >= weights[said[0]] * 0.6).map((t) => FROM[t]!);
  return [...(safe ? (["safety"] as const) : []), ...(calm ? (["owners"] as const) : []), ...strong].slice(0, 2);
}

export interface Entry { car: Car; cost: Costs }
const list = (a: string[]) => (a.length < 2 ? a[0] : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);
const usd = (n: number) => "$" + n.toLocaleString("en-US");
/** Five-year dollars as a monthly figure, to the nearest $5. */
const monthly = (n: number) => usd(Math.round(n / (YEARS * 12) / 5) * 5);

/** How well a car does on one thing, 0 to 5. Null when we do not know. */
export function mark(m: Matter, e: Entry, all: Entry[]): number | null {
  if (m === "safety") return e.car.stars;
  if (m === "owners") {
    const mine = e.car.gripes?.index;
    return mine == null ? null : (5 * Math.min(...all.flatMap((x) => x.car.gripes?.index ?? []))) / mine;
  }
  if (m === "cost" || m === "fuel") {
    const of = (x: Entry) => (x.cost.lines.fuel == null ? null : m === "cost" ? x.cost.total : x.cost.lines.fuel);
    const mine = of(e);
    return mine == null ? null : (5 * Math.min(...all.flatMap((x) => of(x) ?? []))) / Math.max(1, mine);
  }
  const t = traitsOf(e.car)[MATTER[m].trait!];
  // An extra row settles it between two roomy cars.
  return m === "room" ? Math.min(5, t * 0.8 + (e.car.seats >= 7 ? 1 : e.car.seats >= 6 ? 0.5 : 0)) : t;
}
/** Costs are averages, so a gap under 5% is not a win. Our own scores need half a point.
 *  Owners choose whether to complain, so that needs a gap of a quarter. */
export const CLEAR = (m: Matter) => (m === "owners" ? 1 : m === "cost" || m === "fuel" ? 0.24 : 0.5);

/** The one car clearly ahead on something, if there is one and every car has a figure. */
function leader(m: Matter, all: Entry[]): Entry | null {
  const marks = all.map((e) => ({ e, n: mark(m, e, all) }));
  if (marks.length < 2 || marks.some((x) => x.n == null)) return null;
  marks.sort((a, b) => b.n! - a.n!);
  return marks[0].n! - marks[1].n! >= CLEAR(m) ? marks[0].e : null;
}

/** One thing each car wins at, most important first, for a label above it. */
export function claims(all: Entry[], picked: Matter[]): Map<string, Matter> {
  const out = new Map<string, Matter>();
  for (const m of [...picked, ...MATTERS.filter((x) => !picked.includes(x))]) {
    const e = leader(m, all);
    if (e && !out.has(e.car.id)) out.set(e.car.id, m);
  }
  return out;
}

const known = (all: Entry[]) => all.filter((e) => e.cost.lines.fuel != null).sort((a, b) => a.cost.total - b.cost.total);
const the = (e: Entry) => `the ${e.car.model}`;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export interface Headline { head: string; say: string }

/** The answer at the top of the page, led by what this person cares about, then what choosing it costs them. */
export function headline(all: Entry[], picked: Matter[]): Headline | null {
  if (all.length < 2) return null;
  // One unknown fuel bill means nobody can be called cheapest.
  const priced = known(all).length === all.length ? known(all) : [];
  return picked.length ? forYou(all, picked, priced) : forAnyone(all, priced);
}

/** Nobody has told us what matters, so: who is cheapest, by how much, and what the others give you instead. */
function forAnyone(all: Entry[], priced: Entry[]): Headline {
  const won = claims(all, []);
  if (priced.length < all.length) {
    const says = all.filter((e) => won.has(e.car.id)).map((e) => `${cap(the(e))} is ${MATTER[won.get(e.car.id)!].top}.`);
    return { head: "Each of these wins at something else", say: says.join(" ") || "Pick what matters to you and we will say which one it points to." };
  }
  const [first, second] = priced;
  const level = priced.filter((e) => e.cost.total - first.cost.total < first.cost.total * 0.05);
  const head = level.length === all.length ? "These cost about the same to own"
    : level.length > 1 ? `The ${list(level.map((e) => nameOf(e.car)))} are the cheapest to own`
    : `The ${nameOf(first.car)} is the cheapest to own, by about ${monthly(second.cost.total - first.cost.total)} a month`;
  const rest = priced.filter((e) => won.has(e.car.id) && won.get(e.car.id) !== "cost").map((e) => {
    const more = level.includes(e) ? "" : `, for about ${monthly(e.cost.total - first.cost.total)} a month more`;
    return `${cap(the(e))} is ${MATTER[won.get(e.car.id)!].top}${more}.`;
  });
  return { head, say: rest.join(" ") || (level.length === all.length ? "So pick the one you like best." : `${cap(the(priced[priced.length - 1]))} costs the most, about ${monthly(priced[priced.length - 1].cost.total - first.cost.total)} a month more.`) };
}

function forYou(all: Entry[], picked: Matter[], priced: Entry[]): Headline {
  const nouns = list(picked.map((m) => MATTER[m].noun));
  const missing = [...new Set(picked.flatMap((m) => all.filter((e) => mark(m, e, all) == null)))];
  const scored = all.map((e) => ({ e, n: picked.reduce((s, m) => s + (mark(m, e, all) ?? 0), 0) / picked.length })).sort((a, b) => b.n - a.n);
  const need = Math.max(...picked.map(CLEAR)) / picked.length;
  const front = scored.filter((x) => scored[0].n - x.n < need).map((x) => x.e);
  const unsure = !priced.length && picked.some((m) => m === "cost" || m === "fuel");
  if (unsure) return { head: `We cannot settle ${nouns} for these`, say: `We have no fuel figure for ${list(missing.filter((e) => e.cost.lines.fuel == null).map(the))}, so any answer would be a guess.` };
  if (missing.length === all.length) return { head: `We cannot settle ${nouns} for these`, say: "None of them has a figure for that yet. Try something else that matters to you." };

  const gaps = picked.flatMap((m) => {
    const who = m === "safety" || m === "owners" ? all.filter((e) => mark(m, e, all) == null) : [];
    return who.length ? [` We have no ${m === "safety" ? "crash rating" : "complaint record"} for ${list(who.map(the))}, so check that yourself.`] : [];
  });
  const note = gaps.join("");
  const cheapest = priced[0];
  const extra = (e: Entry) => (e.cost.lines.fuel == null || !cheapest ? 0 : e.cost.total - cheapest.cost.total);
  if (front.length === all.length) {
    const top = [...front].sort((a, b) => extra(b) - extra(a))[0];
    return { head: `For ${nouns}, there is little between them`, say: (cheapest && extra(top) >= 3000 && !picked.includes("cost") ? `So let cost decide: ${the(cheapest)} is about ${monthly(extra(top))} a month cheaper to own than ${the(top)}.` : "Pick something else that matters, or go with the one you like.") + note };
  }
  if (front.length > 1) {
    const by = [...front].filter((e) => e.cost.lines.fuel != null).sort((a, b) => a.cost.total - b.cost.total);
    const gap = by.length > 1 ? by[by.length - 1].cost.total - by[0].cost.total : 0;
    return { head: `For ${nouns}, it is between the ${list(front.map((e) => nameOf(e.car)))}`, say: (gap >= 3000 && cheapest ? `${cap(the(by[0]))} is about ${monthly(gap)} a month cheaper to own than ${the(by[by.length - 1])}.` : (cheapest ? "They cost about the same to own too, so drive them all." : "Drive them all and see which one you like.")) + note };
  }

  const won = front[0];
  const says = picked.filter((m) => m !== "cost").flatMap((m) => {
    if (mark(m, won, all) == null) return [];
    if (leader(m, all) === won) return [`is ${MATTER[m].top}`];
    if (m === "safety") return [`has ${won.car.stars} of 5 crash-test stars`];
    const other = leader(m, all);
    if (m === "owners") return other ? [`draws more owner complaints than ${the(other)}`] : [];
    return other ? [`gives up some ${m === "fuel" ? "fuel savings" : MATTER[m].noun} to ${the(other)}`] : [];
  });
  const more = extra(won);
  if (won.cost.lines.fuel != null && cheapest) says.push(more < cheapest.cost.total * 0.05 ? (won === cheapest ? "is the cheapest to own" : "costs about as little to own as any of these") : `costs about ${monthly(more)} a month more to own than ${the(cheapest)}`);
  const body = picked.length === 1 && picked[0] === "cost" && priced.length > 1
    ? `It saves you about ${monthly(priced[1].cost.total - won.cost.total)} a month next to ${the(priced[1])}, and ${monthly(priced[priced.length - 1].cost.total - won.cost.total)} next to ${the(priced[priced.length - 1])}.`
    : says.length ? `It ${list(says.map((x, i) => (i && says[i - 1].startsWith("is ") ? x.replace(/^is /, "") : x)))}.` : "";
  return { head: `For ${nouns}, it is the ${nameOf(won.car)}`, say: (priced.length === 2 && picked.length === 1 && picked[0] === "cost" ? `It saves you about ${monthly(priced[1].cost.total - won.cost.total)} a month.` : body) + note };
}

/** Shade for one row of the table: 1 is clearly better, -1 clearly worse, 0 no real difference or unknown.
 *  `full` is how big the spread has to be for the strongest shade, so near ties stay plain.
 *  The scale stops at twice that, so one very expensive car does not make the rest look alike. */
export function shades(values: (number | null)[], lowIsGood: boolean, full: (min: number) => number): number[] {
  const known = values.filter((v): v is number => v != null);
  if (known.length < 2) return values.map(() => 0);
  const min = Math.min(...known), max = Math.max(...known);
  if (min === max) return values.map(() => 0);
  const enough = Math.max(1e-9, full(min)), strength = Math.min(1, (max - min) / enough), range = Math.min(max - min, 2 * enough);
  return values.map((v) => (v == null ? 0 : (0.5 - Math.min(1, (lowIsGood ? v - min : max - v) / range)) * 2 * strength));
}

const KEY = "blindspot-matters";
export interface Saved { picked: Matter[]; quiz: boolean }
export const loadMatters = (): Saved => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "") as Saved;
    return { picked: s.picked.filter((m) => MATTERS.includes(m)).slice(0, MOST_MATTERS), quiz: !!s.quiz };
  } catch { return { picked: [], quiz: false }; }
};
/** Kept in this browser only. Call it with quiz true when someone finishes a quiz themselves, not when they open a friend's result. */
export const saveMatters = (picked: Matter[], quiz: boolean) => { try { localStorage.setItem(KEY, JSON.stringify({ picked, quiz })); } catch { /* private mode */ } };
