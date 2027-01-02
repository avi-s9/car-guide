import { CARS, withDelivery, type Car } from "./cars.ts";
import { DECK, type DeckCar } from "./deck.ts";

/** What the drive-in works out about someone. Each one runs both ways. */
export const DIMS = ["boxy", "loud", "retro", "size", "sport", "lux", "rugged", "quirk"] as const;
export type Dim = (typeof DIMS)[number];
type Vec = Record<Dim, number>;

const SIZE: Record<Car["cls"], number> = { small: 0, sport: 1, sedan: 2, csuv: 2, msuv: 3, suv3: 4, van: 4, truck: 4 };
const looks = (c: Car): Vec => ({ boxy: c.boxy, loud: c.loud, retro: c.retro, size: SIZE[c.cls], sport: c.sport, lux: c.lux, rugged: c.rugged, quirk: c.quirk });

/** Measures each car against the others in its own group, so "boxy" means boxier than most. */
function standard(all: Vec[]): (v: Vec) => Vec {
  const at = DIMS.map((d) => {
    const mean = all.reduce((s, v) => s + v[d], 0) / all.length;
    return { d, mean, sd: Math.sqrt(all.reduce((s, v) => s + (v[d] - mean) ** 2, 0) / all.length) || 1 };
  });
  return (v) => Object.fromEntries(at.map(({ d, mean, sd }) => [d, Math.max(-2.2, Math.min(2.2, (v[d] - mean) / sd))])) as Vec;
}
const ofDeck = standard(DECK.map((c) => c.is)), ofMarket = standard(CARS.map(looks));
const DECK_Z = DECK.map((c) => ofDeck(c.is));
const NEW_Z = new Map(CARS.map((c) => [c.id, ofMarket(looks(c))]));

/** 0 not seen, 1 not for me, 2 it's nice, 3 I want it. One per deck car, in order. */
export type Reactions = number[];
/** Enough to say something about someone. */
export const ENOUGH = 12;
const WORTH = [0, -1, 0.15, 1];

/** Two reactions per hex digit, so a whole taste is twelve characters in a link. */
export const packTaste = (r: Reactions) => Array.from({ length: DECK.length / 2 }, (_, i) => ((r[i * 2] ?? 0) * 4 + (r[i * 2 + 1] ?? 0)).toString(16)).join("");
export function unpackTaste(s: string): Reactions | null {
  if (!/^[0-9a-f]+$/.test(s) || s.length !== DECK.length / 2) return null;
  const r = [...s].flatMap((ch) => { const n = parseInt(ch, 16); return [n >> 2, n & 3]; });
  return r.filter(Boolean).length >= ENOUGH ? r : null;
}

/** Solves for the pull of each dimension at once, so liking old cars is not mistaken for liking curves. */
function solve(rows: Vec[], y: number[]): number[] {
  const n = DIMS.length, hold = 4;
  const a = DIMS.map((p, i) => [...DIMS.map((q, j) => rows.reduce((s, r) => s + r[p] * r[q], 0) + (i === j ? hold : 0)), rows.reduce((s, r, k) => s + r[p] * y[k], 0)]);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (j !== i) {
    const f = a[j][i] / a[i][i];
    for (let k = i; k <= n; k++) a[j][k] -= f * a[i][k];
  }
  return a.map((row, i) => row[n] / row[i]);
}

export interface Feature { slug: string; title: string; tag: string; say: string; ink: string; like: Partial<Vec> }
/** What is showing tonight. The one whose shape is closest to someone's taste becomes their poster. */
export const FEATURES: Feature[] = [
  { slug: "square-deal", title: "Square Deal", tag: "They said it needed curves. They were wrong.", ink: "#7a5a1e", like: { boxy: 1, loud: -0.7, sport: -0.3 },
    say: "You like a car drawn with a ruler. Flat roof, upright glass, nothing to prove. If it looks like it was designed by a patient engineer, you are already walking around it." },
  { slug: "nothing-but-curves", title: "Nothing But Curves", tag: "Not one straight line in the whole picture.", ink: "#7c1f3a", like: { boxy: -1, retro: 0.7, rugged: -0.3 },
    say: "You fall for shape first. Long roofs, soft fenders, a tail that took someone a year to get right. You look back at a parked car, and you think people who do not are strange." },
  { slug: "turn-it-up", title: "Turn It Up", tag: "Rated L, for everything.", ink: "#a3260f", like: { loud: 1, sport: 0.6, quirk: 0.2 },
    say: "Subtle was offered and you declined. You want stripes, wings, and a color with its own name. Your neighbors will know when you are home, and when you are thinking about leaving." },
  { slug: "the-late-braker", title: "The Late Braker", tag: "Based on a true corner.", ink: "#0f4c75", like: { sport: 1, size: -0.8, lux: -0.3 },
    say: "Small, light, and pointed at a bend. You would trade the cupholders for better steering, and have said so out loud. Nobody was surprised." },
  { slug: "the-sleeper", title: "The Sleeper", tag: "Looks asleep. Is not.", ink: "#26413c", like: { sport: 1, loud: -0.7 },
    say: "You want the fast one that nobody notices. No wing, no stripes, just a very short trip to the speed limit and an innocent face at the lights." },
  { slug: "mud-season", title: "Mud Season", tag: "The road ended. They did not.", ink: "#4d5a24", like: { rugged: 1, boxy: 0.5, lux: -0.3 },
    say: "You want to hose it out. Every car you reached for looks better dirty, and could drive over the ones you passed on." },
  { slug: "small-wonder", title: "Small Wonder", tag: "Five stars. Four seats. One of them real.", ink: "#1d6b62", like: { size: -1, quirk: 0.5, sport: -0.3, loud: -0.3 },
    say: "You are drawn to small cars with big character. You have said “look at its little face” about a vehicle, and you would say it again." },
  { slug: "soft-close", title: "Soft Close", tag: "You will not hear it coming. That is the point.", ink: "#2c3e57", like: { lux: 1, loud: -0.7, rugged: -0.3 },
    say: "Quiet money, quieter doors. You want the car that whispers and then turns out to have the best seats on the street. Badges are for people who need the help." },
  { slug: "big-entrance", title: "Big Entrance", tag: "Now playing on every lane at once.", ink: "#5b2670", like: { size: 1, loud: 0.6, lux: 0.5 },
    say: "You want presence. A car you can spot from the far end of the parking lot, mostly because it is most of the parking lot. Understated is a word for other people's cars." },
  { slug: "tomorrow-please", title: "Tomorrow, Please", tag: "Coming soon. Impatiently.", ink: "#123a6b", like: { retro: -1, quirk: 0.4 },
    say: "Old cars are lovely and you would like to leave now. You reached for the newest shapes on the screen, and your dream dashboard has not been invented yet." },
  { slug: "the-good-old-days", title: "The Good Old Days", tag: "They do not make them like this. They checked.", ink: "#6b3a17", like: { retro: 1, quirk: -0.3 },
    say: "You were born for an earlier showroom. Chrome, real bumpers, a door that shuts with a thunk. The newer the car, the faster your finger moved." },
  { slug: "what-is-that-thing", title: "What Is That Thing?", tag: "Critics are confused. Critics are delighted.", ink: "#8a3c12", like: { quirk: 1, loud: 0.2, sport: -0.3 },
    say: "You skipped the pretty ones and fell for the strange ones. If a car makes strangers argue at a stoplight, it is doing what you bought it for." },
  { slug: "honest-work", title: "Honest Work", tag: "No stunts. No doubles. Starts every time.", ink: "#3f4a4f", like: { quirk: -0.8, lux: -0.5, loud: -0.5 },
    say: "No theater. You like a car that knows its job and does not want to talk about it. You have been let down by interesting things before." },
];
export const EASY: Feature = { slug: "easy-crowd", title: "Standing Ovation", tag: "They clapped for the previews.", ink: "#1d6b62", like: {},
  say: "You wanted nearly everything we showed you. This is a lovely way to live and a terrible way to pick a car, so lean on the practical questions for the next part." };
export const TOUGH: Feature = { slug: "tough-crowd", title: "Tough Crowd", tag: "One thumb. Sideways.", ink: "#3b2f4a", like: {},
  say: "Seventy years of cars, and you sat there with your arms folded. We respect it. The bright side is that whatever finally gets a yes from you will be right." };
export const ALL_FEATURES = [...FEATURES, EASY, TOUGH];

export interface Pull { dim: Dim; /** -1 to 1, where 1 is this person's strongest pull. */ at: number }
export interface Taste {
  code: string;
  reactions: Reactions;
  wanted: DeckCar[];
  passed: DeckCar[];
  /** Length one, or all zero when every car got the same reaction. */
  pull: Vec;
  clear: boolean;
  feature: Feature;
  /** The wanted car that sums them up. */
  star: DeckCar;
}

const dot = (a: Vec, b: Partial<Vec>) => DIMS.reduce((s, d) => s + a[d] * (b[d] ?? 0), 0);
const size = (a: Partial<Vec>) => Math.sqrt(DIMS.reduce((s, d) => s + (a[d] ?? 0) ** 2, 0)) || 1;

/** How well a poster describes someone. Saying the opposite of what they chose costs it more than missing something does. */
const suits = (pull: Vec, f: Feature) => dot(pull, f.like) / size(f.like) - 2 * DIMS.reduce((s, d) => s + Math.max(0, -pull[d] * (f.like[d] ?? 0)), 0);

const memo = new Map<string, Taste>();
export function tasteFrom(code: string): Taste | null {
  const had = memo.get(code);
  if (had) return had;
  const reactions = unpackTaste(code);
  if (!reactions) return null;
  const seen = reactions.flatMap((r, i) => (r ? [i] : []));
  const worth = seen.map((i) => WORTH[reactions[i]]);
  const mean = worth.reduce((a, b) => a + b, 0) / worth.length;
  const raw = solve(seen.map((i) => DECK_Z[i]), worth.map((w) => w - mean));
  const long = Math.sqrt(raw.reduce((s, w) => s + w * w, 0));
  const clear = long > 1e-6;
  const pull = Object.fromEntries(DIMS.map((d, i) => [d, clear ? raw[i] / long : 0])) as Vec;
  const by = (n: number) => seen.filter((i) => reactions[i] === n).sort((a, b) => dot(pull, DECK_Z[b]) - dot(pull, DECK_Z[a])).map((i) => DECK[i]);
  const wanted = by(3), passed = by(1).reverse();
  const share = wanted.length / seen.length;
  const feature = share >= 0.8 ? EASY : !wanted.length || (passed.length / seen.length >= 0.85) ? TOUGH
    : [...FEATURES].sort((a, b) => suits(pull, b) - suits(pull, a))[0];
  const t: Taste = { code, reactions, wanted, passed, pull, clear, feature, star: wanted[0] ?? by(2)[0] ?? DECK[seen[seen.length - 1]] };
  memo.set(code, t);
  return t;
}

/** How much a new car's looks and character suit someone. Around zero is the average car. */
export const appeal = (c: Car, t: Taste) => dot(t.pull, NEW_Z.get(c.id)!);
/** What taste adds to a 0 to 1 match. Enough to reorder good fits, never enough to beat a need. */
export const lean = (c: Car, t: Taste) => 0.13 * Math.tanh(appeal(c, t) / 1.4);

const orders = new Map<string, Map<string, number>>();
/** Where a car comes among every new one, 1 being the closest to this taste. */
export function placeOf(c: Car, t: Taste): number {
  let o = orders.get(t.code);
  if (!o) orders.set(t.code, (o = new Map([...CARS].sort((a, b) => appeal(b, t) - appeal(a, t)).map((x, i) => [x.id, i + 1]))));
  return o.get(c.id)!;
}

/** [less of it, more of it] */
export const ENDS: Record<Dim, [string, string]> = {
  boxy: ["Curves", "Corners"], loud: ["Blends in", "Stands out"], retro: ["The future", "The past"], size: ["Small", "Big"],
  sport: ["Easy ride", "Sharp drive"], lux: ["No frills", "Plush"], rugged: ["Pavement", "Dirt"], quirk: ["Familiar", "Odd"],
};
const KIND: Record<Dim, [string, string]> = {
  boxy: ["curviest", "boxiest"], loud: ["quietest-looking", "loudest-looking"], retro: ["newest-looking", "oldest-looking"], size: ["smallest", "biggest"],
  sport: ["most easygoing", "sportiest"], lux: ["plainest", "plushest"], rugged: ["most road-bound", "toughest"], quirk: ["most familiar", "oddest"],
};
const LIKE: Record<Dim, [string, string]> = {
  boxy: ["all curves", "boxy"], loud: ["easy to miss", "hard to miss"], retro: ["modern to look at", "a throwback"], size: ["small", "big"],
  sport: ["easygoing", "fun to drive"], lux: ["simple inside", "plush"], rugged: ["made for pavement", "made for dirt"], quirk: ["familiar", "a bit odd"],
};

/** Strongest pulls first. */
export const pulls = (t: Taste): Pull[] => {
  const top = Math.max(...DIMS.map((d) => Math.abs(t.pull[d]))) || 1;
  return DIMS.map((dim) => ({ dim, at: t.pull[dim] / top })).sort((a, b) => Math.abs(b.at) - Math.abs(a.at));
};

export interface Proof { dim: Dim; text: string }
/** What they did that shows it. Only said when their own reactions back it up. */
export function proof(t: Taste): Proof[] {
  const seen = DECK.map((c, i) => ({ c, i, r: t.reactions[i] })).filter((x) => x.r);
  const usual = t.wanted.length / seen.length;
  const out: Proof[] = [];
  for (const { dim, at } of pulls(t)) {
    if (Math.abs(at) < 0.35 || out.length === 3) break;
    const up = at > 0 ? 1 : 0;
    const most = [...seen].sort((a, b) => (DECK_Z[b.i][dim] - DECK_Z[a.i][dim]) * (up ? 1 : -1)).slice(0, 6);
    const got = most.filter((x) => x.r === 3).length, no = most.filter((x) => x.r === 1).length;
    const least = [...seen].sort((a, b) => (DECK_Z[a.i][dim] - DECK_Z[b.i][dim]) * (up ? 1 : -1)).slice(0, 6);
    const turned = least.filter((x) => x.r === 1).length;
    if (got >= 3 && got / 6 > usual + 0.1) out.push({ dim, text: `wanted ${got} of the 6 ${KIND[dim][up]}` });
    else if (turned >= 3 && turned > no) out.push({ dim, text: `passed on ${turned} of the 6 ${KIND[dim][1 - up]}` });
  }
  return out;
}

/** The wanted car this new one takes after, and how. */
export function echo(c: Car, t: Taste): { car: DeckCar; how: string[] } | null {
  const z = NEW_Z.get(c.id)!;
  let best: { car: DeckCar; near: number; how: string[] } | null = null;
  for (const car of t.wanted) {
    const d = DECK_Z[DECK.indexOf(car)];
    const shared = DIMS.filter((k) => Math.abs(z[k]) > 0.45 && Math.abs(d[k]) > 0.45 && z[k] > 0 === d[k] > 0 && z[k] > 0 === t.pull[k] > 0 && Math.abs(t.pull[k]) > 0.12)
      .sort((a, b) => Math.abs(z[b] * d[b] * t.pull[b]) - Math.abs(z[a] * d[a] * t.pull[a]));
    const near = dot(z, d) / (size(z) * size(d)) + shared.length * 0.12;
    if (shared.length && (!best || near > best.near)) best = { car, near, how: shared.slice(0, 2).map((k) => LIKE[k][z[k] > 0 ? 1 : 0]) };
  }
  return best && { car: best.car, how: best.how };
}

export interface Limits { budget: number; seats: number }
/** Hydrogen cars are left out because almost nobody can fill one up. */
const within = (c: Car, l: Limits) => !c.powers.every((p) => p === "f") && withDelivery(c) <= l.budget && c.seats >= l.seats;
const spread = (cars: Car[], n: number) => {
  const makes = new Set<string>();
  return cars.filter((c) => !makes.has(c.make) && makes.add(c.make)).slice(0, n);
};
/** New cars closest to this taste, one from each brand. */
export const showing = (t: Taste, l: Limits, n = 6) => spread(CARS.filter((c) => within(c, l)).sort((a, b) => appeal(b, t) - appeal(a, t)), n);

export interface Duo {
  both: number;
  same: number;
  wanted: DeckCar[];
  /** One wanted it and the other passed. */
  fights: { car: DeckCar; fan: 0 | 1 }[];
  title: string;
  say: string;
}
export function duo(a: Taste, b: Taste): Duo {
  const idx = DECK.map((_, i) => i).filter((i) => a.reactions[i] && b.reactions[i]);
  const same = idx.filter((i) => a.reactions[i] === b.reactions[i]).length;
  const wanted = idx.filter((i) => a.reactions[i] === 3 && b.reactions[i] === 3).map((i) => DECK[i]);
  const gap = (i: number) => Math.abs(dot(a.pull, DECK_Z[i]) - dot(b.pull, DECK_Z[i]));
  const fights = idx.filter((i) => Math.abs(a.reactions[i] - b.reactions[i]) === 2).sort((x, y) => gap(y) - gap(x)).map((i) => ({ car: DECK[i], fan: (a.reactions[i] === 3 ? 0 : 1) as 0 | 1 }));
  // Mostly what they tapped, partly whether the same things pull them in.
  const met = idx.length ? 0.2 * (1 + dot(a.pull, b.pull)) + 0.6 - 0.6 * idx.reduce((s, i) => s + Math.abs(a.reactions[i] - b.reactions[i]), 0) / (2 * idx.length) : 0;
  const [title, say] = met >= 0.8 ? ["Buddy movie", "One set of keys would do. Somebody should still check that you are two people."]
    : met >= 0.66 ? ["Romantic comedy", "Mostly in step, with a few scenes of shouting in a parking lot."]
      : met >= 0.5 ? ["Courtroom drama", "There is a deal to be made here. It will take snacks and a whiteboard."]
        : ["Disaster movie", "You should not share a car. You may not want to share a driveway."];
  return { both: idx.length, same, wanted, fights, title, say };
}
/** New cars neither would sulk in: ranked by whoever likes each one least. */
export const shared = (a: Taste, b: Taste, l: Limits, n = 3) => {
  const worst = (c: Car) => Math.max(placeOf(c, a), placeOf(c, b)) + Math.min(placeOf(c, a), placeOf(c, b)) * 0.15;
  return spread(CARS.filter((c) => within(c, l)).sort((x, y) => worst(x) - worst(y)), n);
};

/* Links. Names are optional and only ever there because someone typed one. */
export const tidyName = (s: string) => s.replace(/[^\p{L}\p{N} '’-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 14).trim();
const label = (name: string) => (tidyName(name) ? "~" + encodeURIComponent(tidyName(name)) : "");
const unlabel = (s: string | undefined) => { try { return tidyName(decodeURIComponent(s ?? "")); } catch { return ""; } };
export interface Who { taste: Taste; name: string }
export const tasteHash = (code: string, name = "") => `#taste-${code}${label(name)}`;
export const versusHash = (w: Who) => `#drive-in-${w.taste.code}${label(w.name)}`;
export const duoHash = (a: Who, b: Who) => `#duo-${a.taste.code}${label(a.name) || "~"}-${b.taste.code}${label(b.name) || "~"}`;
export type Seat = { at: "drivein"; rival: Who | null } | { at: "taste"; who: Who } | { at: "duo"; a: Who; b: Who };
export function readTaste(hash: string): Seat | null {
  const who = (code: string, name?: string): Who | null => { const taste = tasteFrom(code); return taste && { taste, name: unlabel(name) }; };
  if (hash === "#drive-in") return { at: "drivein", rival: null };
  const one = hash.match(/^#(taste|drive-in)-([0-9a-f]+)(?:~(.*))?$/);
  if (one) { const w = who(one[2], one[3]); return one[1] === "taste" ? w && { at: "taste", who: w } : { at: "drivein", rival: w }; }
  const two = hash.match(/^#duo-([0-9a-f]+)~(.*?)-([0-9a-f]{12})~(.*)$/);
  const a = two && who(two[1], two[2]), b = two && who(two[3], two[4]);
  return a && b ? { at: "duo", a, b } : null;
}

const KEY = "blindspot-taste";
/** This browser's own taste, if its owner has been to the drive-in. */
export function myTaste(): Who | null {
  try { const o = JSON.parse(localStorage.getItem(KEY) ?? "null"); const taste = o && tasteFrom(String(o.code)); return taste ? { taste, name: tidyName(String(o.name ?? "")) } : null; } catch { return null; }
}
export const saveTaste = (code: string, name: string) => { try { localStorage.setItem(KEY, JSON.stringify({ code, name: tidyName(name) })); } catch { /* private mode */ } };
