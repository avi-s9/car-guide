import { CARS, byId, list, money, nameOf, withDelivery, type Car, type CarClass } from "./cars.ts";

/** The used-car detective: what is known about one model and year, and what to ask and check before buying. */

export type Part = "engine" | "transmission" | "electrical" | "steering" | "brakes" | "speed" | "suspension" | "body" | "glass" | "fuel" | "lights" | "tires" | "airbags" | "camera" | "autobrake" | "doors" | "stability" | "seats" | "belts" | "lane";

export interface UsedYear {
  y: number;
  /** Owner complaints per car sold. 100 is the average car of the same age. Null when too few were sold or the counts do not agree. */
  i: number | null;
  /** Complaints NHTSA holds for it today. */
  n: number;
  /** What they are about, most common first, as a percent of complaints. One can name several. */
  p: [Part, number][];
  /** The middle half of the mileages owners gave. */
  m: [number, number] | null;
  /** Phrases owners of this one use far more than owners of other cars. */
  w: string[];
  /** Combined mpg across the versions sold, or null for electric. */
  g: [number, number] | null;
  /** What NHTSA files it under. */
  f: [make: string, name: string][];
}
export interface UsedCar {
  id: string;
  name: string;
  make: string;
  model: string;
  cls: CarClass;
  covers: string | null;
  /** The same car on the new-car lot. */
  now: string | null;
  years: UsedYear[];
}
export interface UsedFile { seen: string; complaints: number; cars: UsedCar[] }

/** Only fetched once someone looks at used cars, so it does not slow the home page down. */
let file: Promise<UsedFile> | null = null;
export const loadUsed = () => (file ??= import("../data/used.json").then((m) => m.default as unknown as UsedFile).catch((e) => { file = null; throw e; }));

/** The newest year counts are still filling up for. */
export const EARLY = 2023;
export const USED_NOW = 2027;

export const PART_NAME: Record<Part, string> = {
  engine: "the engine", transmission: "the transmission", electrical: "electrical problems", steering: "steering", brakes: "brakes", speed: "surging or hesitating", suspension: "suspension", body: "the body and frame",
  glass: "windows and wipers", fuel: "the fuel system", lights: "lights", tires: "tires and wheels", airbags: "airbags", camera: "the backup camera", autobrake: "automatic braking", doors: "doors and locks", stability: "stability control", seats: "seats", belts: "seat belts", lane: "lane assist",
};
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const partTitle = (p: Part) => cap(PART_NAME[p].replace(/^the /, ""));

/* ---------- Verdict ---------- */

export type Mood = "good" | "usual" | "ask" | "prime" | "cold";
export const moodOf = (i: number | null): Mood => (i == null ? "cold" : i < 70 ? "good" : i < 130 ? "usual" : i < 200 ? "ask" : "prime");
export const STAMP: Record<Mood, string> = { good: "Good lead", usual: "Usual suspect", ask: "Needs questioning", prime: "Prime suspect", cold: "Cold case" };
export const MOOD_KEY: Record<Mood, string> = { good: "Fewer complaints", usual: "About average", ask: "More", prime: "Twice as many or worse", cold: "No fair count" };

/** Complaints against the average car of the same age. Rounded hard, because owners choose whether to file. */
export function howMany(i: number): string {
  const x = i / 100;
  if (x >= 1.75) return `about ${x < 2.25 ? "twice" : `${Math.round(x * 2) / 2} times`} as many complaints as the average car`;
  if (x >= 1.3) return "more complaints than the average car";
  if (x >= 0.7) return "about as many complaints as the average car";
  if (x > 0.4) return "about half the complaints of the average car";
  return "far fewer complaints than the average car";
}

export const yearOf = (c: UsedCar, y: number) => c.years.find((x) => x.y === y);
/** The closest year with clearly fewer complaints, since a near one costs about the same. Nothing when this one is already fine. */
export function betterYear(c: UsedCar, y: number): UsedYear | null {
  const me = yearOf(c, y);
  if (me?.i == null || me.i < 70) return null;
  return c.years.filter((x) => x.i != null && x.y !== y && Math.abs(x.y - y) <= 4 && x.i <= me.i! * 0.65 && x.i < 110).sort((a, b) => Math.abs(a.y - y) - Math.abs(b.y - y) || a.i! - b.i!)[0] ?? null;
}
const fewer = (a: number, b: number) => {
  const r = a / b;
  return r <= 0.28 ? "about a quarter of" : r <= 0.4 ? "about a third of" : r <= 0.58 ? "about half" : "fewer than two thirds of";
};
/** The one thing to take away, and the sentence under it. */
export function verdict(c: UsedCar, y: number): { head: string; more: string } {
  const me = yearOf(c, y)!, mood = moodOf(me.i), it = `${y} ${c.model}`, better = betterYear(c, y);
  const top = me.p.slice(0, 2).map(([p]) => PART_NAME[p]);
  const about = top.length ? `Complaints are mostly about ${list(top)}.` : "";
  if (mood === "cold") return { head: `No fair count for the ${it}`, more: `We do not have a complaint rate we trust for this year, so let the recalls and your own inspection decide. ${about}` };
  const counted = `Owners of the ${it} filed ${howMany(me.i!)} of the same age.`;
  if (better) {
    const point = `The ${better.y} drew ${fewer(better.i!, me.i!)} the complaints.`;
    return mood === "usual"
      ? { head: `Fine, but the ${better.y} is the one to find`, more: `${counted} ${point} ${about}` }
      : { head: `Look for a ${better.y} instead`, more: `${counted} ${point} ${about}` };
  }
  if (mood === "good") return { head: `A good year for the ${c.model}`, more: `${counted} ${about} Now find out how this one was treated.` };
  if (mood === "usual") return { head: `An ordinary year for the ${c.model}`, more: `${counted} ${about} How this one was looked after matters more than the year.` };
  return { head: `Make this ${c.model} prove itself`, more: `${counted} ${about} No nearby year is clearly better.` };
}

/* ---------- Reading a listing ---------- */

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
const ALIAS: [RegExp, string][] = [[/\bchevy\b/i, "chevrolet"], [/\bvw\b/i, "volkswagen"], [/\bmercedes(?!-)\b/i, "mercedes-benz"], [/\bbenz\b/i, ""], [/\bland ?cruiser\b/i, "land cruiser"]];
/** Shorter names people and listings use. */
const ALSO: Record<string, string[]> = {
  "ford-f-250-f-350": ["f250", "f350"], "chevrolet-silverado-2500-3500": ["silverado2500", "silverado3500"], "gmc-sierra-2500-3500": ["sierra2500", "sierra3500"], "ram-2500-3500": ["ram2500", "ram3500"], "ram-1500": ["ram1500", "ram"],
  "chevrolet-silverado-1500": ["silverado"], "gmc-sierra-1500": ["sierra"], "mercedes-benz-glk-glc": ["glk", "glc"], "mercedes-benz-m-class-gle": ["gle", "mclass", "ml350"], "mercedes-benz-gl-gls": ["gls", "gl450"], "land-rover-discovery": ["lr4", "lr3"],
  "chrysler-town-country": ["townandcountry"], "bmw-3-series": ["320i", "328i", "330i", "335i", "340i"], "bmw-5-series": ["528i", "530i", "535i", "540i"], "volkswagen-golf": ["gti"], "mazda3": ["mazda3"], "mazda6": ["mazda6"], "mazda5": ["mazda5"],
};
export interface Listing { car: UsedCar | null; year: number | null; miles: number | null; price: number | null }
/** Picks the car, year, miles and price out of a listing title such as "2017 Honda CR-V EX-L, 62k miles, $18,500". */
export function readListing(text: string, cars: UsedCar[]): Listing {
  let t = ` ${text} `;
  for (const [re, to] of ALIAS) t = t.replace(re, to);
  const take = (re: RegExp) => { const m = t.match(re); if (m) t = t.replace(m[0], " "); return m; };
  const num = (s: string) => (/k$/i.test(s.trim()) ? parseFloat(s) * 1000 : +s.replace(/,/g, ""));
  const p = take(/\$\s?(\d{1,3}(?:,\d{3})+|\d{1,3}(?:\.\d)?\s?k\b|\d{3,6})/i);
  const m = take(/(\d{1,3}(?:,\d{3})+|\d{1,3}(?:\.\d)?\s?k|\d{4,6})\s*(?:miles|mile|mi)\b/i) ?? take(/\b(\d{2,3}\s?k)\b/i);
  const y = take(/\b(20[012]\d|199\d)\b/) ?? take(/['’](\d\d)\b/);
  const year = y ? (y[1].length === 2 ? 2000 + +y[1] : +y[1]) : null;
  const hay = plain(t);
  let best: UsedCar | null = null, size = 0;
  for (const c of cars) {
    for (const key of [plain(c.name), plain(c.model), ...(ALSO[c.id] ?? [])]) {
      // A bare "300" or "q5" is fine with its make, but two letters alone could be anything.
      if (!hay.includes(key)) continue;
      if (key.length < 3 && !hay.includes(plain(c.make))) continue;
      const score = key.length + (hay.includes(plain(c.make)) ? 20 : 0);
      if (score > size) { best = c; size = score; }
    }
  }
  return { car: best, year, miles: m ? within(num(m[1]), 0, 500000) : null, price: p ? within(num(p[1]), 200, 300000) : null };
}
const within = (n: number, lo: number, hi: number) => (Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n) : null);

/* ---------- Links ---------- */

export interface Lead { id: string; year: number; miles: number | null; price: number | null }
export const leadHash = (l: Lead, at: "used" | "check" = "used") => {
  const q = [l.miles != null && `miles=${l.miles}`, l.price != null && `price=${l.price}`].filter(Boolean).join("&");
  return `#${at}-${l.id}-${l.year}${q ? `?${q}` : ""}`;
};
export function readLead(hash: string): { at: "wall" } | { at: "case" | "check"; lead: Lead } | null {
  let h = hash;
  try { h = decodeURIComponent(hash); } catch { /* a broken link still opens */ }
  if (/^#used(\?|$)/.test(h)) return { at: "wall" };
  const m = h.match(/^#(used|check)-([a-z0-9-]+)-(\d{4})(?:\?(.*))?$/);
  if (!m) return null;
  const q = new URLSearchParams(m[4] ?? ""), n = (k: string, hi: number) => (q.get(k) ? within(+q.get(k)!, 0, hi) : null);
  return { at: m[1] === "check" ? "check" : "case", lead: { id: m[2], year: +m[3], miles: n("miles", 500000), price: n("price", 300000) } };
}

/* ---------- Miles, money and the new one ---------- */

/** About what Americans drive in a year, which is also what the rest of the site assumes. */
const USUAL_MILES = 12000;
export function milesSay(year: number, miles: number): string {
  const age = Math.max(1, USED_NOW - 1 - year), each = miles / age;
  const a = `About ${(Math.round(each / 500) * 500).toLocaleString("en-US")} miles a year. `;
  if (each < 5000) return `${a}That is low. Ask why, and check the age of the tires, because cars that sit have troubles of their own.`;
  if (each < USUAL_MILES * 0.8) return `${a}That is on the low side.`;
  if (each <= USUAL_MILES * 1.25) return `${a}That is ordinary.`;
  return `${a}That is a lot. Highway miles are easier on a car, so ask what kind they were, and ask for service records.`;
}
/** The same car new, and what buying used actually saves. */
export function versusNew(c: UsedCar, price: number | null): { car: Car; say: string; close: boolean } | null {
  const car = c.now ? byId.get(c.now) : undefined;
  if (!car) return null;
  const fresh = withDelivery(car), save = price == null ? null : fresh - price;
  if (save == null) return { car, close: false, say: `A new ${nameOf(car)} starts at about ${money(Math.round(fresh / 100) * 100)} with delivery.` };
  const close = save < fresh * 0.2;
  return {
    car, close,
    say: save <= 0
      ? `A new ${nameOf(car)} starts at about ${money(Math.round(fresh / 100) * 100)} with delivery. That is no more than this one.`
      : `A new ${nameOf(car)} starts at about ${money(Math.round(fresh / 100) * 100)} with delivery, so this one saves you about ${money(Math.round(save / 100) * 100)}.${close ? " That is not much for giving up a full warranty." : ""}`,
  };
}
/** Used years of a car on the new lot. */
export const usedOf = (cars: UsedCar[], c: Car) => cars.filter((u) => u.now === c.id);

/* ---------- Recalls, straight from NHTSA ---------- */

export interface Recall { id: string; part: string; when: string; what: string; risk: string; fix: string; park: boolean }
const sentence = (s: string) => {
  const t = (s ?? "").replace(/\s+/g, " ").trim();
  // Older records are typed in capitals, which nobody can read.
  return t && t === t.toUpperCase() ? t.toLowerCase().replace(/(^|[.!?]\s+)([a-z])/g, (_, a, b) => a + b.toUpperCase()) : t;
};
const tidyPart = (s: string) => cap((s ?? "Other").split(":").slice(0, 2).join(", ").toLowerCase());
/** dd/mm/yyyy, which is how the recall service writes it. */
const monthOf = (s: string) => { const m = (s ?? "").match(/^(\d\d)\/(\d\d)\/(\d{4})$/); return m ? `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][+m[2] - 1] ?? ""} ${m[3]}`.trim() : ""; };
interface RawRecall { NHTSACampaignNumber: string; Component: string; ReportReceivedDate: string; Summary: string; Consequence: string; Remedy: string; parkIt: boolean; parkOutSide: boolean }
export function tidyRecalls(raw: RawRecall[]): Recall[] {
  const seen = new Map<string, { at: string; r: Recall }>();
  for (const x of raw) {
    if (seen.has(x.NHTSACampaignNumber)) continue;
    seen.set(x.NHTSACampaignNumber, { at: (x.ReportReceivedDate ?? "").split("/").reverse().join(""), r: { id: x.NHTSACampaignNumber, part: tidyPart(x.Component), when: monthOf(x.ReportReceivedDate), what: sentence(x.Summary), risk: sentence(x.Consequence), fix: sentence(x.Remedy), park: !!(x.parkIt || x.parkOutSide) } });
  }
  return [...seen.values()].sort((a, b) => Number(b.r.park) - Number(a.r.park) || b.at.localeCompare(a.at)).map((s) => s.r);
}
const NHTSA = "https://api.nhtsa.gov";
const ask = (kind: string, [make, name]: [string, string], year: number) => `${NHTSA}/${kind}?make=${encodeURIComponent(make.toLowerCase())}&model=${encodeURIComponent(name)}&modelYear=${year}`;
/** NHTSA answers "nothing found" with an error code but a proper empty list, so the body decides. */
async function read<T>(url: string): Promise<T[]> {
  const d = await (await fetch(url, { signal: AbortSignal.timeout?.(20000) })).json();
  if (!Array.isArray(d?.results)) throw new Error("unexpected answer");
  return d.results;
}
export const recallsFor = async (y: UsedYear) => tidyRecalls((await Promise.all(y.f.map((f) => read<RawRecall>(ask("recalls/recallsByVehicle", f, y.y))))).flat());

export interface Said { id: number; when: string; text: string; parts: string }
interface RawSaid { odiNumber: number; dateComplaintFiled: string; components: string; summary: string }
/** What owners wrote, newest first. The biggest file is enough, and can be a few hundred kilobytes, so it waits for a tap. */
export async function owners(y: UsedYear): Promise<Said[]> {
  const raw = await read<RawSaid>(ask("complaints/complaintsByVehicle", y.f[0], y.y));
  return raw.map((c) => ({ id: c.odiNumber, when: c.dateComplaintFiled, text: sentence(c.summary).replace(/^[.\s]+/, ""), parts: c.components ?? "" }))
    .filter((c) => c.text.length > 80).sort((a, b) => b.id - a.id);
}
const RAW: Record<Part, RegExp> = {
  engine: /(^|,)ENGINE/, transmission: /POWER TRAIN/, electrical: /ELECTRICAL SYSTEM|HYBRID/, steering: /STEERING/, brakes: /SERVICE BRAKES|PARKING BRAKE/, speed: /VEHICLE SPEED/, suspension: /SUSPENSION/, body: /STRUCTURE/, glass: /VISIBILITY/, fuel: /FUEL/, lights: /LIGHTING/,
  tires: /TIRES|WHEELS/, airbags: /AIR BAGS/, camera: /BACK OVER/, autobrake: /FORWARD COLLISION/, doors: /LATCHES/, stability: /STABILITY|TRACTION/, seats: /(^|,)SEATS/, belts: /SEAT BELTS/, lane: /LANE/,
};
export const isAbout = (s: Said, p: Part) => RAW[p].test(s.parts);

export const NEW_COUNT = CARS.length;
