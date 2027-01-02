import { CARS, CLASS_NAME, POWER_NAME, byId, gripeWords, gripeYears, has, money, pumpable, withDelivery, type Car, type CarClass, type Power } from "./cars.ts";
import { appeal, echo, tasteFrom } from "./taste.ts";
import { TRAITS, openNeed, rank, ruledOut, traitsOf, zero, type Need, type Profile, type Ranked, type Result, type Trait } from "./match.ts";

/** The straightforward quiz. Every question can be skipped, and every answer means what it says. */
interface Choice {
  text: string;
  /** Short form, for the summary above the shortlist. */
  short?: string;
  add?: Partial<Record<Trait, number>>;
  need?: Partial<Need>;
  cls?: CarClass;
  power?: Power;
  safe?: boolean;
  calm?: boolean;
}
export interface Ask {
  id: "budget" | "seats" | "use" | "body" | "fuel" | "awd" | "matters";
  label: string;
  ask: string;
  note: string;
  /** How many can be picked. */
  max: number;
  options: Choice[];
}

const upTo = (n: number): Choice => ({ text: `Up to ${money(n)}`, need: { budget: n } });
const BODIES: CarClass[] = ["small", "sedan", "sport", "csuv", "msuv", "suv3", "van", "truck"];

export const ASKS: Ask[] = [
  {
    id: "budget", label: "Budget", max: 1,
    ask: "What is the most you want to spend?",
    note: "For a new car at its starting price, with delivery. Tax and options come on top.",
    options: [...[25000, 30000, 35000, 40000, 50000, 60000, 80000].map(upTo), { text: "No limit", need: { budget: Infinity } }],
  },
  {
    id: "seats", label: "Seats", max: 1,
    ask: "How many people does it need to seat?",
    note: "Count the most you carry on a regular week, including you.",
    options: [
      { text: "1 or 2", need: { seats: 2 } },
      { text: "3 or 4", need: { seats: 4 } },
      { text: "5", need: { seats: 5 } },
      { text: "6 or 7", need: { seats: 7 }, add: { space: 2 } },
      { text: "8 or more", need: { seats: 8 }, add: { space: 2 } },
    ],
  },
  {
    id: "use", label: "Used for", max: 3,
    ask: "What will you mostly use it for?",
    note: "Pick up to three.",
    options: [
      { text: "Commuting", add: { thrift: 2, green: 2 } },
      { text: "Family and errands", add: { space: 3, thrift: 1 } },
      { text: "City driving and tight parking", short: "City driving", add: { compact: 4 } },
      { text: "Long highway trips", short: "Highway trips", add: { lux: 2, space: 1 } },
      { text: "Towing or hauling", add: { haul: 5 } },
      { text: "Dirt roads, trails or camping", short: "Dirt and trails", add: { rugged: 4 } },
    ],
  },
  {
    id: "body", label: "Body type", max: 8,
    ask: "Which kinds of car would you consider?",
    note: "Pick any that appeal. Skip this to keep every kind in play, including ones you may not have thought of.",
    options: BODIES.map((cls) => ({ text: CLASS_NAME[cls], cls })),
  },
  {
    id: "fuel", label: "Fuel", max: 4,
    ask: "What are you happy for it to run on?",
    note: "Pick any. Electric and plug-in cars are much easier to live with if you can charge at home.",
    options: [
      { text: "Gas", power: "g" },
      { text: "Hybrid, never plugged in", short: "Hybrid", power: "h" },
      { text: "Plug-in hybrid", power: "p" },
      { text: "Electric", power: "e" },
    ],
  },
  {
    id: "awd", label: "All-wheel drive", max: 1,
    ask: "Do you need all-wheel drive?",
    note: "It helps you get moving on snow, ice and dirt. It often costs extra.",
    options: [
      { text: "No", need: { awd: "no" } },
      { text: "Nice to have", need: { awd: "nice" } },
      { text: "Yes, I need it", short: "Needed", need: { awd: "must" } },
    ],
  },
  {
    id: "matters", label: "Matters most", max: 3,
    ask: "What matters most to you?",
    note: "Pick up to three. Owner complaints are the best free clue to reliability, but they are not the same thing.",
    options: [
      { text: "Low price", add: { thrift: 5 } },
      { text: "Using less gas", add: { green: 5 } },
      { text: "Crash-test rating", safe: true },
      { text: "Comfort and a nice interior", short: "Comfort", add: { lux: 5 } },
      { text: "Room for people and stuff", short: "Room", add: { space: 5 } },
      { text: "Fun to drive", add: { sport: 5 } },
      { text: "Something you do not see everywhere", short: "Something different", add: { quirk: 5 } },
      { text: "Fewer complaints from owners", short: "Fewer complaints", calm: true },
    ],
  },
];
/** The questions above, plus the cars already in mind. */
export const FINDER_STEPS = ASKS.length + 1;
export const MAX_MINE = 3;

export interface Found {
  /** Picked option numbers for each question. Empty means skipped. */
  picks: number[][];
  /** Cars they are already considering. */
  mine: string[];
  /** What the drive-in found, as it travels in links. */
  taste?: string;
}
export const blank = (): Found => ({ picks: ASKS.map(() => []), mine: [] });

/** Links look like #f-2.1.03....1.02/toyota-rav4: one group of digits per question, then car ids. */
export const finderHash = (f: Found) => "#f-" + f.picks.map((p) => p.join("")).join(".") + f.mine.map((m) => "/" + m).join("") + (f.taste ? "~" + f.taste : "");
export function readFinder(hash: string): Found | null {
  const m = hash.match(/^#f-([\d.]*)((?:\/[a-z0-9-]+)*)(?:~([0-9a-f]+))?$/);
  if (!m) return null;
  const groups = m[1].split(".");
  if (groups.length !== ASKS.length) return null;
  const picks = groups.map((g, i) => [...new Set([...g].map(Number))].filter((n) => n < ASKS[i].options.length).slice(0, ASKS[i].max).sort());
  const mine = [...new Set(m[2].split("/"))].filter((id) => byId.has(id)).slice(0, MAX_MINE);
  return m[3] && tasteFrom(m[3]) ? { picks, mine, taste: m[3] } : { picks, mine };
}

const chosen = (f: Found, id: Ask["id"]) => {
  const i = ASKS.findIndex((a) => a.id === id);
  return f.picks[i].map((n) => ASKS[i].options[n]);
};

export function finderProfile(f: Found): Profile {
  const weights = zero(), need = openNeed();
  let safe = false, calm = false;
  for (const a of ASKS) for (const o of chosen(f, a.id)) {
    for (const [t, v] of Object.entries(o.add ?? {})) weights[t as Trait] += v!;
    Object.assign(need, o.need ?? {});
    if (o.cls) need.onlyClasses = [...(need.onlyClasses ?? []), o.cls];
    if (o.power) need.powers = [...(need.powers ?? []), o.power];
    if (o.safe) safe = true;
    if (o.calm) calm = true;
  }
  // Nothing said about taste: lean gently on price and room so the list is not arbitrary.
  if (TRAITS.every((t) => !weights[t])) { weights.thrift = 1; weights.space = 1; }
  return { weights, need, safe, calm, taste: f.taste ? tasteFrom(f.taste) : null };
}

/** Cars that pass every limit so far. */
export const fitting = (f: Found): Set<string> => {
  const { need } = finderProfile(f);
  return new Set(CARS.filter((c) => !ruledOut(c, need).length).map((c) => c.id));
};

export interface Change { label: string; found: Found; count: number; bent: Result["relaxed"][number] }

/** Single answers that, if loosened, would let more cars in. Least painful first. */
export function changes(f: Found): Change[] {
  const now = fitting(f).size;
  const at = (id: Ask["id"]) => ASKS.findIndex((a) => a.id === id);
  const swap = (id: Ask["id"], v: number[]): Found => ({ ...f, picks: f.picks.map((p, i) => (i === at(id) ? v : p)) });
  const out: Change[] = [];
  const offer = (label: string, found: Found, bent: Change["bent"]) => {
    const count = fitting(found).size;
    if (count > now) out.push({ label, found, count, bent });
    return count > now;
  };
  if (chosen(f, "awd")[0]?.need?.awd === "must") offer("Make all-wheel drive optional", swap("awd", [1]), "awd");
  if (f.picks[at("fuel")].length) offer("Allow any fuel", swap("fuel", []), "powers");
  const b = f.picks[at("budget")][0];
  if (b != null) for (let i = b + 1; i < ASKS[at("budget")].options.length; i++) {
    const o = ASKS[at("budget")].options[i];
    if (offer(Number.isFinite(o.need!.budget!) ? `Raise the budget to ${money(o.need!.budget!)}` : "Remove the budget limit", swap("budget", [i]), "budget")) break;
  }
  if (f.picks[at("body")].length) offer("Allow any body type", swap("body", []), "classes");
  return out;
}

export interface Shortlist {
  result: Result;
  relaxed: Result["relaxed"];
  /** What they asked for, before anything was bent. */
  asked: Profile;
  picks: Ranked[];
  mine: Ranked[];
  /** How many cars pass what they actually asked for. */
  count: number;
}

const SIZE = 5;

export function shortlist(f: Found): Shortlist {
  const count = fitting(f).size;
  let relaxed: Result["relaxed"] = [];
  let result: Result;
  // Bend one answer if that is enough, before letting rank() bend several.
  const one = count ? undefined : changes(f)[0];
  if (one) { result = rank(finderProfile(one.found)); relaxed = [one.bent]; }
  else { result = rank(finderProfile(f)); relaxed = result.relaxed; }

  const others = result.fits.filter((r) => !f.mine.includes(r.car.id));
  // One per make first, so the list shows the breadth of the market and not one showroom.
  const makes = new Set<string>();
  const firsts = others.filter((r) => !makes.has(r.car.make) && makes.add(r.car.make));
  const picks = firsts.slice(0, SIZE);
  for (const r of others) if (picks.length < SIZE && !picks.includes(r)) picks.push(r);
  picks.sort((a, b) => b.score - a.score || a.car.price - b.car.price);
  const mine = f.mine.map((id) => result.all.find((r) => r.car.id === id)!);
  return { result, relaxed, asked: finderProfile(f), picks, mine, count };
}

/** Share of the lot that starts at a higher price, in whole percent. */
const cheaperThan = (c: Car) => Math.round((100 * CARS.filter((o) => withDelivery(o) > withDelivery(c)).length) / CARS.length);

const GOOD: Record<Exclude<Trait, "thrift" | "green">, string> = {
  sport: "More fun to drive than most",
  lux: "Comfortable, with a nicer interior than most",
  rugged: "Built with rough roads in mind",
  quirk: "Not one you see everywhere",
  space: "Plenty of room",
  compact: "Small enough to park easily",
  haul: "Good for hauling",
};
const POOR: Record<Exclude<Trait, "thrift">, string> = {
  sport: "Not especially fun to drive",
  lux: "Plain interior",
  rugged: "Not meant for rough roads",
  quirk: "A common sight",
  space: "Tight on room",
  compact: "Large, so harder to park",
  green: "Gas only, with no hybrid version",
  haul: "Not built for hauling",
};

/** The versions of this car that match the fuel they asked for. */
const wanted = (c: Car, n: Need) => (n.powers ? c.powers.filter((p) => n.powers!.includes(p)) : c.powers);

/** Pass what they asked for, not a loosened version, so anything we bent shows up under check. */
export function reasons(c: Car, p: Profile): { good: string[]; check: string[] } {
  const t = traitsOf(c), n = p.need;
  const cares = [...TRAITS].filter((k) => p.weights[k] >= 1).sort((a, b) => p.weights[b] - p.weights[a]);
  const good: string[] = [], check: string[] = ruledOut(c, n);

  const under = n.budget - withDelivery(c);
  if (Number.isFinite(under) && under >= 1000) good.push(`${c.delivery == null ? "About " : ""}${money(Math.floor(under / 100) * 100)} under your limit`);
  if (p.safe && c.stars === 5) good.push(`5 of 5 stars overall from NHTSA (${c.starsYear} model)`);
  const g = c.gripes;
  if (p.calm && g && g.index < 80) good.push(`Owner complaints: ${gripeWords(g).toLowerCase()} (${gripeYears(g)})`);
  const pull = p.taste && appeal(c, p.taste), like = p.taste && pull! > 0.9 ? echo(c, p.taste) : null;
  if (like) good.push(`Your taste: ${like.how.join(" and ")}, like the ${like.car.short}`);
  for (const k of cares) {
    if (k === "green") {
      const saver = wanted(c, n).filter((x) => x === "e" || x === "h" || x === "p");
      if (saver.length) good.push(`${c.powers.length === 1 ? "Every version is" : "You can get it as"} ${saver.map((x) => POWER_NAME[x]).join(" or ")}`);
    } else if (k === "thrift") {
      const pct = cheaperThan(c);
      if (pct >= 60) good.push(`Starts lower than ${pct}% of new cars on sale`);
      else if (pct <= 40) check.push(`Starts higher than ${100 - pct}% of new cars on sale`);
    } else if (k === "space" && t[k] === 3) good.push("Reasonable room for its size");
    else if (t[k] >= (k === "compact" || k === "haul" ? 3 : 4)) good.push(GOOD[k]);
  }

  // Worth hearing even if they did not ask, but asking moves it up.
  const grumble = g && g.index > (p.calm ? 120 : 174) ? `Owner complaints: ${gripeWords(g).toLowerCase()}${g.about ? `, most often about ${g.about}` : ""} (${gripeYears(g)})` : null;
  if (p.calm) check.push(...(grumble ? [grumble] : g ? [] : ["We have no owner complaint count we trust for it"]));

  const versions = wanted(c, n);
  const saver = p.weights.green >= 5 && c.powers[0] === "g" ? versions.find((x) => x !== "g") : undefined;
  const priced = versions.includes(c.powers[0]) ? saver : versions[0];
  if (priced) check.push(`The price shown is for the ${POWER_NAME[c.powers[0]]} version, so ask what the ${POWER_NAME[priced]} costs`);
  if (n.awd !== "no" && c.drive === "o") check.push("All-wheel drive is only on some versions and may cost more");
  if (n.awd === "nice" && c.drive === "n") check.push("Not sold with all-wheel drive");
  if (p.safe && c.stars == null) check.push("NHTSA has no overall crash rating for this model year");
  if (p.safe && c.stars != null && c.stars < 5) check.push(`${c.stars} of 5 stars overall from NHTSA`);
  if (p.weights.haul >= 5) check.push("We do not have tow ratings, so check it can pull what you need");
  for (const k of cares) if (k !== "thrift" && t[k] <= 2 && !(k === "green" && versions.some((x) => x !== "g"))) check.push(POOR[k]);
  if (pull && pull < -0.9) check.push("Not much like the cars you wanted at the drive-in");
  if (grumble && !p.calm) check.push(grumble);
  if (!pumpable(c) && has(c, "e")) check.push("Electric only, so plan where you will charge");
  if (c.delivery == null) check.push("Delivery charge not published, so the total is our estimate");
  return { good: good.slice(0, 4), check: check.slice(0, 3) };
}

/** What they asked for, for the summary row. */
export const summary = (f: Found) => [
  ...ASKS.map((a, step) => ({ step, label: a.label, value: chosen(f, a.id).map((o) => o.short ?? o.text).join(", ") || "Any" })),
  { step: ASKS.length, label: "Already considering", value: f.mine.map((id) => byId.get(id)!.model).join(", ") || "None added" },
];
