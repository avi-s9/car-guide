import { withDelivery, type Car } from "./cars.ts";

/** What someone can change on the comparison page. Everything else comes from the published figures below. */
export interface Assumptions {
  /** Miles a year. */
  miles: number;
  /** Dollars per gallon of regular. */
  gas: number;
  /** Dollars per kWh. */
  power: number;
  loan: boolean;
}
export const YEARS = 5;
/** EIA: regular gas for the week of 28 Dec 2026, and home electricity for 2026. */
export const USUAL: Assumptions = { miles: 15000, gas: 3.32, power: 0.18, loan: true };
/** Extra per gallon over regular, same EIA week. */
const EXTRA = { r: 0, p: 1.04, d: 1.39 };

export const COST_SOURCES = {
  aaa: { name: "AAA Your Driving Costs 2026", url: "https://newsroom.aaa.com/wp-content/uploads/2026/09/8-YDC-Brochure_2026-1.pdf" },
  resale: { name: "iSeeCars 2026 study", url: "https://www.iseecars.com/cars-that-hold-their-value-study" },
  gas: { name: "EIA, week of 28 December 2026", url: "https://www.eia.gov/dnav/pet/pet_pri_gnd_dcus_nus_w.htm" },
  power: { name: "EIA, 2026 average", url: "https://www.eia.gov/outlooks/steo/" },
};

type Kind = "g" | "h" | "e";
interface Typical {
  /** Regular gas, from AAA fuel cost per mile at its $4.152 a gallon. */
  mpg?: number;
  /** kWh per 100 miles, from AAA charging cost at its 18 cents. */
  kwh?: number;
  /** Dollars a year, full coverage. */
  insurance: number;
  /** Dollars per mile for maintenance, repairs and tires. */
  upkeep: number;
}
const SEDAN: Record<Kind, Typical> = {
  g: { mpg: 28.1, insurance: 1704, upkeep: 0.1218 },
  h: { mpg: 43.4, insurance: 1706, upkeep: 0.1079 },
  e: { kwh: 26.4, insurance: 2070, upkeep: 0.1068 },
};
const BIG_SUV: Record<Kind, Typical> = {
  g: { mpg: 20.3, insurance: 2423, upkeep: 0.1219 },
  h: { mpg: 29.8, insurance: 2534, upkeep: 0.1268 },
  e: { kwh: 33.7, insurance: 2070, upkeep: 0.1189 },
};
/** AAA averages, five best sellers per group. AAA has no group for sports cars or minivans, so they borrow the nearest. */
const TYPICAL: Record<Car["cls"], Record<Kind, Typical>> = {
  small: { ...SEDAN, g: { mpg: 31.5, insurance: 1623, upkeep: 0.111 } },
  sedan: SEDAN,
  sport: SEDAN,
  csuv: {
    g: { mpg: 26.1, insurance: 2188, upkeep: 0.1303 },
    h: { mpg: 36, insurance: 2294, upkeep: 0.1004 },
    e: { kwh: 28.6, insurance: 2277, upkeep: 0.0935 },
  },
  msuv: BIG_SUV,
  suv3: BIG_SUV,
  van: BIG_SUV,
  truck: {
    g: { mpg: 17.3, insurance: 2139, upkeep: 0.1192 },
    h: { mpg: 19.8, insurance: 2178, upkeep: 0.1026 },
    e: { kwh: 45.3, insurance: 2294, upkeep: 0.1079 },
  },
};
const MIDSIZE_TRUCK: Typical = { mpg: 18.1, insurance: 1867, upkeep: 0.1126 };
const MIDSIZE = new Set(["ford-maverick", "ford-ranger", "chevrolet-colorado", "gmc-canyon", "toyota-tacoma", "nissan-frontier", "honda-ridgeline", "jeep-gladiator", "hyundai-santa-cruz"]);

/** AAA averages as a share of its average $39,376 car, over five years. */
const TAXES = (802 * YEARS) / 39376;
const INTEREST = (1184 * YEARS) / 39376;

/** The price is for the version listed first, so the costs are too. */
const kindOf = (c: Car): Kind => (c.powers[0] === "e" ? "e" : c.powers[0] === "h" || c.powers[0] === "p" ? "h" : "g");
const typicalFor = (c: Car): Typical => (MIDSIZE.has(c.id) && kindOf(c) === "g" ? MIDSIZE_TRUCK : TYPICAL[c.cls][kindOf(c)]);

/** Share of the price gone after five years: iSeeCars averages, by what matters most. */
export function lossRate(c: Car): { rate: number; of: string } {
  if (c.powers[0] === "e") return { rate: 0.572, of: "electric cars" };
  if (c.powers[0] === "h") return { rate: 0.354, of: "hybrids" };
  if (c.cls === "truck") return { rate: 0.342, of: "pickups" };
  if (c.cls === "csuv" || c.cls === "msuv" || c.cls === "suv3") return { rate: 0.449, of: "SUVs" };
  return { rate: 0.418, of: "new cars overall" };
}

export type CostKey = "value" | "fuel" | "insurance" | "upkeep" | "taxes" | "interest";
export interface Costs {
  /** Five-year dollars, each to the nearest $100 so the total adds up. Null when we cannot say. */
  lines: Record<CostKey, number | null>;
  total: number;
  month: number;
  /** What it should list for after five years. */
  worth: number;
  /** Fuel comes from this car's EPA figure, not an average for its kind. */
  ownFuel: boolean;
  /** Priced well above the cars AAA averages, so insurance and repairs will likely run higher. */
  pricey: boolean;
}

const hundred = (n: number) => Math.round(n / 100) * 100;

function fuelPerMile(c: Car, a: Assumptions): { cost: number | null; own: boolean } {
  if (c.powers[0] === "f") return { cost: null, own: false };
  const gallon = a.gas + EXTRA[c.fuel ?? "r"];
  const onGas = c.pricedMpg ? gallon / c.pricedMpg : null;
  const onPower = c.pricedKwh ? (c.pricedKwh / 100) * a.power : null;
  if (c.powers[0] === "e" && onPower != null) return { cost: onPower, own: true };
  // Plug-in hybrids: half the miles on each.
  if (c.powers[0] === "p" && onGas != null && onPower != null) return { cost: (onGas + onPower) / 2, own: true };
  if ((c.powers[0] === "g" || c.powers[0] === "h") && onGas != null) return { cost: onGas, own: true };
  const t = typicalFor(c);
  return { cost: t.kwh ? (t.kwh / 100) * a.power : a.gas / t.mpg!, own: false };
}

export function costsOf(c: Car, a: Assumptions, worthGuess?: number): Costs {
  const paid = withDelivery(c), t = typicalFor(c), miles = a.miles * YEARS;
  const fuel = fuelPerMile(c, a);
  const worth = worthGuess ?? hundred(c.price * (1 - lossRate(c).rate));
  const lines: Costs["lines"] = {
    value: hundred(paid - worth),
    fuel: fuel.cost == null ? null : hundred(fuel.cost * miles),
    insurance: hundred(t.insurance * YEARS),
    upkeep: hundred(t.upkeep * miles),
    taxes: hundred(paid * TAXES),
    interest: a.loan ? hundred(paid * INTEREST) : 0,
  };
  const total = Object.values(lines).reduce<number>((s, n) => s + (n ?? 0), 0);
  return { lines, total, month: Math.round(total / (YEARS * 12) / 5) * 5, worth, ownFuel: fuel.own, pricey: paid > (c.cls === "truck" ? 80000 : 60000) };
}

export const COST_NAME: Record<CostKey, string> = {
  value: "Lost value",
  fuel: "Fuel",
  insurance: "Insurance",
  upkeep: "Upkeep and tires",
  taxes: "Taxes and registration",
  interest: "Loan interest",
};
export const COST_KEYS = Object.keys(COST_NAME) as CostKey[];

export interface Verdict { head: string; say: string }
const usd = (n: number) => "$" + Math.round(n).toLocaleString("en-US");
const REASON: Record<CostKey, string> = {
  value: "holding its value better", fuel: "using less fuel", insurance: "cheaper insurance",
  upkeep: "cheaper upkeep", taxes: "lower taxes", interest: "less loan interest",
};

/** The answer in words. Averages cannot settle a small gap, so a small gap is called a tie. */
export function verdict(cars: Car[], costs: Costs[]): Verdict | null {
  if (cars.length < 2) return null;
  // A car with a missing cost would win unfairly.
  const known = cars.map((car, i) => ({ car, cost: costs[i] })).filter((x) => x.cost.lines.fuel != null);
  if (known.length < 2) return null;
  known.sort((a, b) => a.cost.total - b.cost.total);
  const [first, second] = known, last = known[known.length - 1];
  const name = (c: Car) => `${c.make} ${c.model}`;
  const tie = (a: Costs, b: Costs) => b.total - a.total < a.total * 0.05;
  if (tie(first.cost, last.cost)) return {
    head: "Too close to call on cost",
    say: `Over five years these land within ${usd(last.cost.total - first.cost.total || 100)} of each other, which is less than our estimates can tell apart. Pick the one you like.`,
  };
  const gap = last.cost.total - first.cost.total;
  const biggest = [...COST_KEYS].sort((a, b) => (last.cost.lines[b]! - first.cost.lines[b]!) - (last.cost.lines[a]! - first.cost.lines[a]!))[0];
  let say = `About ${usd(gap)} less over five years than the ${name(last.car)}. The biggest reason is ${biggest === "value" && withDelivery(first.car) < withDelivery(last.car) ? "having less value to lose" : REASON[biggest]}.`;
  const cheapest = [...known].sort((a, b) => withDelivery(a.car) - withDelivery(b.car))[0];
  if (cheapest !== first && withDelivery(first.car) - withDelivery(cheapest.car) >= 500)
    say += ` That is despite costing ${usd(withDelivery(first.car) - withDelivery(cheapest.car))} more to buy than the ${name(cheapest.car)}.`;
  const close = tie(first.cost, second.cost);
  if (close) say += ` The ${name(second.car)} is close enough to call even.`;
  return { head: close ? `The ${name(first.car)} edges it on cost` : `The ${name(first.car)} costs the least to own`, say };
}

