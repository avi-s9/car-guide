import { TRAITS, type Trait, type Weights } from "./match.ts";

export interface Plate {
  slug: string;
  /** Vanity plate, 8 characters at most. */
  tag: string;
  name: string;
  say: string;
  like: Partial<Record<Trait, number>>;
}

export const PLATES: Plate[] = [
  { slug: "snack-captain", tag: "SNAKCPT", name: "the Snack Captain", like: { space: 1 },
    say: "Your car is a hallway, a pantry and a lost-and-found. You have never once left with only what you came for, and everyone rides with you because you have wipes." },
  { slug: "no-signal", tag: "NOSIGNL", name: "the No-Signal Regular", like: { rugged: 1 },
    say: "You own three headlamps and describe rain as “fine”. The car is there to get you to the part where the road stops." },
  { slug: "long-way-home", tag: "LNGWAY", name: "the Long Way Home", like: { sport: 1 },
    say: "The navigation says 12 minutes. You know a 25-minute version with better corners. Errands are an alibi." },
  { slug: "main-character", tag: "MNCHAR", name: "the Main Character", like: { lux: 1 },
    say: "You arrive. Other people just get there. There is a playlist for parking, and the cupholder has only ever met good coffee." },
  { slug: "spreadsheet", tag: "SUMIFS", name: "the Spreadsheet", like: { thrift: 1 },
    say: "You know what you paid per ounce for everything in your fridge. You will pick this car using a formula, and you will be right, and you will bring it up." },
  { slug: "quiet-one", tag: "SHHHHH", name: "the Quiet One", like: { green: 1 },
    say: "You coast to red lights for sport. The gas station attendant has not seen you in months and is starting to worry." },
  { slug: "first-try", tag: "1STTRY", name: "the First-Try Parker", like: { compact: 1 },
    say: "You fit in spaces others drive past sadly. One smooth move, no beeping, and a small nod to nobody." },
  { slug: "what-is-that", tag: "WUTIZIT", name: "the “What Is That?”", like: { quirk: 1 },
    say: "You have explained your car to a stranger at a gas pump and loved every minute. Normal is available. You looked at it once." },
  { slug: "help-me-move", tag: "HELPMOV", name: "the Friend With the Truck", like: { haul: 1 },
    say: "Your phone lights up on the last day of every month. You always say yes, you always bring straps, and you are always paid in pizza." },
  { slug: "valet-carpool", tag: "VIPVAN", name: "the Valet Carpool", like: { lux: 0.75, space: 0.7 },
    say: "Everybody fits and nobody eats back there. You run a small airline with one route, and boarding is by behavior." },
  { slug: "fun-money", tag: "CHEAPFN", name: "the Cheap Thrill", like: { sport: 0.75, thrift: 0.7 },
    say: "You have found the exact point where the grin per dollar peaks, and you live there. The seats are cloth and the exits are excellent." },
  { slug: "cooler-packer", tag: "PKDCOOL", name: "the Cooler Packer", like: { rugged: 0.75, space: 0.7 },
    say: "Two dogs, four chairs, one cooler with a system. You are the reason the group trip actually happens." },
];

const len = (v: Partial<Weights>) => Math.sqrt(TRAITS.reduce((s, t) => s + (v[t] ?? 0) ** 2, 0)) || 1;

/** The plate whose shape is closest to yours. */
export function plateFor(w: Weights): Plate {
  // Sharpen first, so one strong streak beats a bit of everything. Blends need to earn it.
  const v = Object.fromEntries(TRAITS.map((t) => [t, w[t] ** 1.4])) as Weights;
  const cos = (p: Plate) =>
    (TRAITS.reduce((s, t) => s + (p.like[t] ?? 0) * v[t], 0) / (len(p.like) * len(v))) * (Object.keys(p.like).length > 1 ? 0.9 : 1);
  return [...PLATES].sort((a, b) => cos(b) - cos(a))[0];
}
