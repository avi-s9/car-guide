import raw from "../data/cars.json" with { type: "json" };

export type CarClass = "small" | "sedan" | "sport" | "csuv" | "msuv" | "suv3" | "van" | "truck";
export type Power = "g" | "h" | "p" | "e" | "f";

export interface Gripes {
  /** 100 is the average car of the same age, 200 is twice as many complaints. */
  index: number;
  /** Model years covered. */
  from: number;
  to: number;
  count: number;
  /** What owners name most often. */
  about: string | null;
  /** Set when the figure is for more than this one car. */
  covers: string | null;
}

export interface Car {
  id: string;
  make: string;
  model: string;
  year: number | null;
  cls: CarClass;
  powers: Power[];
  price: number;
  /** Delivery charge in dollars, "inc" when the price already has it, null when not published. */
  delivery: number | "inc" | null;
  src: string;
  seats: number;
  drive: "a" | "o" | "n";
  sport: number;
  lux: number;
  rugged: number;
  quirk: number;
  /** How it looks, 0 to 4. Boxy runs from all curves to all corners, retro from futuristic to borrowed from an older car. */
  boxy: number;
  loud: number;
  retro: number;
  line: string;
  mpg: number | null;
  range: number | null;
  ecoYear: number | null;
  /** Where the figures come from, one letter each. See ECO_SOURCES. */
  ecoSrc: string | null;
  /** awd: only the all-wheel-drive version is rated, but the price is for two-wheel drive. near: the closest rated version. */
  ecoNote: "awd" | "near" | null;
  /** Official figures for the version the price is for, which is what running costs need. */
  pricedMpg: number | null;
  /** kWh per 100 miles. */
  pricedKwh: number | null;
  /** Regular, premium or diesel. */
  fuel: "r" | "p" | "d" | null;
  stars: number | null;
  starsYear: number | null;
  /** Owner complaints to NHTSA per car sold, for past model years. Null when too few were sold, it is too new, or sources disagree. */
  gripes: Gripes | null;
  popular: boolean;
}

export const CARS = raw as unknown as Car[];
export const byId = new Map(CARS.map((c) => [c.id, c]));

/** Smallest to largest, which is also how the lot is laid out. */
export const CLASS_ORDER: CarClass[] = ["small", "sedan", "sport", "csuv", "msuv", "suv3", "van", "truck"];
export const CLASS_NAME: Record<CarClass, string> = {
  small: "Small cars",
  sedan: "Sedans & wagons",
  sport: "Coupes & sports cars",
  csuv: "Small SUVs",
  msuv: "Bigger SUVs, two rows",
  suv3: "Three-row SUVs",
  van: "Minivans",
  truck: "Pickups",
};
export const CLASS_ONE: Record<CarClass, string> = {
  small: "small car",
  sedan: "sedan",
  sport: "sports car",
  csuv: "small SUV",
  msuv: "two-row SUV",
  suv3: "three-row SUV",
  van: "minivan",
  truck: "pickup",
};
export const POWER_NAME: Record<Power, string> = {
  g: "gas",
  h: "hybrid",
  p: "plug-in hybrid",
  e: "electric",
  f: "hydrogen",
};

export const SOURCES: Record<string, { name: string; url: string; seen: string }> = {
  c: { name: "CarWhere Research, from makers' price lists", url: "https://www.carwhere.com/research/studies/cheapest-new-cars", seen: "Nov 2026" },
  b: { name: "BMW USA", url: "https://www.bmwusa.com/all-bmws.html", seen: "Dec 2026" },
  m: { name: "Mercedes-Benz USA", url: "https://www.mbusa.com/en/all-vehicles", seen: "Dec 2026" },
  k: { name: "Kelley Blue Book", url: "https://www.kbb.com/new-cars/", seen: "Oct 2026" },
  v: { name: "Cars.com", url: "https://www.cars.com/research/", seen: "Dec 2026" },
  e: { name: "Edmunds", url: "https://www.edmunds.com/car-news/2027-rivian-pricing.html", seen: "Dec 2026" },
};

export const COMPLAINT_SOURCE = { name: "The Lemon Index", url: "https://lemonindex.com/", license: "https://creativecommons.org/licenses/by/4.0/", seen: "Dec 2026" };
/** Complaints against the average car, in words. Rounded hard, because owners choose whether to file. */
export function gripeWords(g: Gripes): string {
  const x = g.index / 100;
  if (x >= 1.75) return `About ${x < 2.25 ? "twice" : `${Math.round(x * 2) / 2} times`} the average`;
  if (x > 1.2) return "More than average";
  if (x >= 0.8) return "About average";
  if (x > 0.6) return "Fewer than average";
  if (x > 0.4) return "About half the average";
  return "Far fewer than average";
}
export const gripeYears = (g: Gripes) => `${g.covers ? `${g.covers}, ` : ""}${g.from === g.to ? g.from : `${g.from} to ${g.to}`} models`;

/** Official mileage and range. FuelEconomy.gov, the usual source, has been down since mid-December 2026. */
export const ECO_SOURCES: Record<string, { name: string; url: string }> = {
  u: { name: "US EPA ratings, listed by ENERGY STAR", url: "https://www.energystar.gov/products/ev_chargers/electric-vehicles-and-hybrids/results" },
  c: { name: "Government of Canada ratings, converted to US units", url: "https://open.canada.ca/data/en/dataset/98f1a129-f628-4ce4-b24d-6f16bf24dd64" },
  m: { name: "EPA rating quoted by the maker or Cars.com", url: "https://www.cars.com/research/" },
};

export const nameOf = (c: Car) => `${c.make} ${c.model}`;
export const list = (a: string[]) => (a.length < 2 ? a[0] : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);
export const money = (n: number) => "$" + Math.round(n).toLocaleString("en-US");
/** Lowest price including delivery where we know it. */
export const sticker = (c: Car) => c.price + (typeof c.delivery === "number" ? c.delivery : 0);
/** Middle of the delivery charges makers do publish. Stands in where one has not, so no car looks cheaper by leaving it out. */
export const TYPICAL_DELIVERY = 1600;
export const withDelivery = (c: Car) => (c.delivery == null ? c.price + TYPICAL_DELIVERY : sticker(c));
export const has = (c: Car, p: Power) => c.powers.includes(p);
export const electricOnly = (c: Car) => c.powers.every((p) => p === "e");
/** Offered with no plug and no hydrogen, so a regular gas station is all it needs. */
export const pumpable = (c: Car) => has(c, "g") || has(c, "h");
export const dealerUrl = (c: Car) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.make} dealer near me`)}`;
