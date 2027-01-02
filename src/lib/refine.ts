import { CARS, CLASS_ONE, money, type CarClass } from "./cars.ts";
import type { Need, Profile, Trait } from "./match.ts";

/** One thing we understood from what someone typed. Each shows as a tag they can take off. */
export interface Tweak {
  key: string;
  label: string;
  need?: Partial<Need>;
  add?: Partial<Record<Trait, number>>;
  onlyClass?: CarClass[];
  notClass?: CarClass[];
  notMake?: string;
}

const CLASS_WORDS: [RegExp, CarClass[], string][] = [
  [/\b(suvs?|crossovers?)\b/, ["csuv", "msuv", "suv3"], "SUVs"],
  [/\b(mini ?vans?|vans?)\b/, ["van"], "minivans"],
  [/\b(trucks?|pick-?ups?)\b/, ["truck"], "pickups"],
  [/\b(sedans?|wagons?|saloons?)\b/, ["sedan", "small"], "sedans"],
  [/\b(hatch(back)?s?|small cars?)\b/, ["small"], "small cars"],
  [/\b(coupes?|convertibles?|sports? cars?|two[- ]seaters?)\b/, ["sport"], CLASS_ONE.sport + "s"],
];
const NUMBER: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
const MAKES = [...new Set(CARS.map((c) => c.make))];
const ALIAS: Record<string, string> = { chevy: "Chevrolet", vw: "Volkswagen", mercedes: "Mercedes-Benz", benz: "Mercedes-Benz", "range rover": "Land Rover", alfa: "Alfa Romeo", caddy: "Cadillac" };
const NOT = /\b(no|not|never|without|except|hate|avoid|don'?t (?:want|like)|anything but)\s+(?:an?\s+|any\s+|more\s+|the\s+|another\s+)?$/;

const SOFT: [RegExp, Omit<Tweak, "key">][] = [
  [/\b(bad |sore |old |creaky )?(knees?|hips?|back pain|bad back|arthritis|easy to get in|step in|elderly|grand(ma|pa|parents?))\b/, { label: "Easy to get in and out of", need: { easyEntry: true } }],
  [/\b(snow|snowy|ice|icy|winters?|awd|4wd|4x4|all[- ]wheel|four[- ]wheel)\b/, { label: "All-wheel drive available", need: { awd: "must" } }],
  [/\b(dogs?|puppy|stroller|car ?seats?|babies|baby|toddlers?|kids?|luggage|cargo|roomy|space|big trunk)\b/, { label: "More room", add: { space: 5 } }],
  [/\b(tow|towing|trailer|boat|camper|haul(ing)?|lumber|plywood)\b/, { label: "Good at hauling", add: { haul: 7 } }],
  [/\b(fun|fast|quick|sporty|corners?|exciting)\b/, { label: "More fun to drive", add: { sport: 6 } }],
  [/\b(quiet|comfort(able)?|comfy|luxury|luxurious|nice inside|plush|fancy)\b/, { label: "Nicer inside", add: { lux: 6 } }],
  [/\b(camp(ing)?|trails?|off[- ]?road(ing)?|dirt|mountains?|hik(e|ing)|ski(ing)?)\b/, { label: "Happy off the pavement", add: { rugged: 6 } }],
  [/\b(cheap(er)?|affordable|value|save money|good mpg|gas mileage|frugal|commut(e|ing|er))\b/, { label: "Cheap to buy and run", add: { thrift: 6 } }],
  [/\b(park(ing)?|city|downtown|compact|tiny garage|small garage|narrow)\b/, { label: "Easy to park", add: { compact: 6 } }],
  [/\b(unusual|weird|different|unique|stand out|interesting)\b/, { label: "Something unusual", add: { quirk: 6 } }],
];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function understand(input: string): Tweak[] {
  const text = " " + input.toLowerCase().replace(/[’]/g, "'") + " ";
  const out: Tweak[] = [];
  const add = (t: Tweak) => { if (!out.some((o) => o.key === t.key)) out.push(t); };

  const cash = text.match(/(?:under|below|less than|max(?:imum)?|up to|budget(?: of| is)?|at most|around|about)\s*\$?\s*(\d[\d,.]*)\s*(k|grand|thousand)?/)
    ?? text.match(/\$\s*(\d[\d,.]*)\s*(k|grand|thousand)?/) ?? text.match(/\b(\d{2,3})\s*(k|grand)\b/);
  if (cash) {
    let n = parseFloat(cash[1].replace(/,/g, ""));
    if (cash[2] || n < 1000) n *= 1000;
    if (n >= 15000 && n <= 500000) add({ key: "budget", label: `Up to ${money(n)}`, need: { budget: n } });
  }
  const seats = text.match(/\b(\d|two|three|four|five|six|seven|eight)[- ]?(?:seats?|seater|people|passengers?|of us|kids and us)\b/);
  if (seats) {
    const n = NUMBER[seats[1]] ?? +seats[1];
    if (n >= 1 && n <= 9) add({ key: "seats", label: `Seats ${n} or more`, need: { seats: n } });
  } else if (/\b(third|3rd)[- ]row\b/.test(text)) add({ key: "seats", label: "Seats 7 or more", need: { seats: 7 } });

  const denied = (at: number) => NOT.test(text.slice(0, at));

  const ev = text.match(/\b(evs?|electrics?|electric cars?|battery cars?)\b/);
  const hybrid = text.match(/\b(hybrids?|plug-?ins?)\b/);
  if (ev) {
    add(denied(ev.index!)
      ? { key: "fuel", label: "Not electric-only", need: { fuel: "gas" } }
      : { key: "fuel", label: "Electric", need: { fuel: "electric", plug: true } });
  } else if (hybrid) add({ key: "fuel", label: "Prefers a hybrid", need: { fuel: "hybrid" } });
  if (/\b(can'?t charge|no (charger|outlet|charging|garage))\b/.test(text)) add({ key: "plug", label: "Nowhere to plug in", need: { plug: false } });

  for (const [re, cls, name] of CLASS_WORDS) {
    const m = text.match(re);
    if (!m) continue;
    add(denied(m.index!) ? { key: "not-" + name, label: `No ${name}`, notClass: cls } : { key: "only-" + name, label: `Just ${name}`, onlyClass: cls });
  }
  for (const [word, make] of [...MAKES.map((m) => [m.toLowerCase(), m]), ...Object.entries(ALIAS)]) {
    const m = text.match(new RegExp(`\\b${esc(word)}s?\\b`));
    // Only exclusions count. Naming a make you like is not a reason to hide the rest of the market.
    if (m && denied(m.index!)) add({ key: "not-" + make, label: `No ${make}`, notMake: make });
  }
  for (const [re, t] of SOFT) {
    const m = text.match(re);
    if (m && !denied(m.index!)) add({ key: t.label, ...t });
  }
  return out;
}

export function applyTweaks(p: Profile, tweaks: Tweak[]): Profile {
  const weights = { ...p.weights };
  const need: Need = { ...p.need };
  let only: CarClass[] | null = need.onlyClasses;
  const notClasses = [...need.notClasses], notMakes = [...need.notMakes];
  for (const t of tweaks) {
    Object.assign(need, t.need ?? {});
    for (const [k, v] of Object.entries(t.add ?? {})) weights[k as Trait] += v!;
    if (t.onlyClass) only = [...(only ?? []), ...t.onlyClass];
    if (t.notClass) notClasses.push(...t.notClass);
    if (t.notMake) notMakes.push(t.notMake);
  }
  return { ...p, weights, need: { ...need, onlyClasses: only, notClasses, notMakes } };
}
