import { list, money } from "./cars.ts";
import { eventById } from "./events.ts";
import type { Run, Told } from "./life.ts";
import { CLEAR, MATTER, mark, type Matter } from "./priorities.ts";

/** How the story ends: which car, why, and whether to buy one at all. */
export interface Ending {
  head: string;
  say: string;
  /** The car it points to. "mine" means keep yours. */
  winner: string | null;
}

/** Gaps smaller than this share of the cost are too close to call on money. */
const CLOSE = 0.05;
const the = (r: Run) => (r.mine ? "your car" : `the ${r.short}`);
const The = (r: Run) => (r.mine ? "Your car" : `The ${r.short}`);
const monthly = (n: number, years: number) => money(Math.round(n / (years * 12) / 5) * 5);

/** Everything a car struggles with, including not fitting the people it starts with. */
const trouble = (r: Run, t: Told) => [...(r.crammed ? ["carrying everyone from day one"] : []), ...t.moments.flatMap((m, i) => (r.judged[i].level === 0 ? [eventById.get(m.id)!.noun] : []))];
/** Short enough to read, however bad it gets. */
const woes = (b: string[]) => (b.length > 3 ? `${b.slice(0, 2).join(", ")} and ${b.length - 2} other things` : list(b));
const strain = (r: Run) => r.judged.reduce((n, j) => n + (j.level === 1 ? 1 : 0), 0);

export function ending(t: Told): Ending | null {
  const e = decide(t);
  return e && { ...e, say: e.say.replace(/ {2,}/g, " ").trim() };
}

function decide(t: Told): Ending | null {
  const { runs, moments, life } = t;
  if (!runs.length) return null;
  const years = life.years, any = moments.length > 0;
  const bad = new Map(runs.map((r) => [r.id, trouble(r, t)]));
  const least = Math.min(...runs.map((r) => bad.get(r.id)!.length));
  const pool = runs.filter((r) => bad.get(r.id)!.length === least).sort((a, b) => a.cost.total - b.cost.total);
  const news = runs.filter((r) => !r.mine);
  const mine = runs.find((r) => r.mine) ?? null;

  if (runs.length === 1) {
    const [r] = runs, b = bad.get(r.id)!;
    return { winner: null, head: b.length ? `${The(r)} struggles with ${woes(b)}` : any ? `${The(r)} gets through all of it` : `${The(r)} costs about ${money(r.cost.month)} a month to live with`, say: "Add another car, or the one you own now, to see whether something else does better." };
  }

  // Something only counts when every car still in the running has a figure for it, and we say when one does not.
  const wanted = life.matters.filter((m) => m !== "cost");
  const blank = (m: Matter) => pool.filter((r) => mark(m, r, pool) == null);
  const picked = wanted.filter((m) => !blank(m).length);
  const missing = wanted.filter((m) => blank(m).length);
  const skipped = missing.length && pool.length > 1 ? ` We have no ${list(missing.map((m) => (m === "owners" ? "owner complaint" : MATTER[m].noun)))} figure for ${list([...new Set(missing.flatMap(blank))].map(the))}, so that did not count.` : "";
  /** The best of these for this person: what they care about first, then money, then fewer awkward moments. */
  const choose = (from: Run[]): { run: Run; by: "only" | "taste" | "money" | "ease" } => {
    if (from.length === 1) return { run: from[0], by: "only" };
    const cheap = [...from].sort((a, b) => a.cost.total - b.cost.total);
    const asks = picked;
    if (asks.length) {
      const scored = from.map((r) => ({ r, n: asks.reduce((s, m) => s + mark(m, r, from)!, 0) / asks.length })).sort((a, b) => b.n - a.n);
      const need = Math.max(...asks.map(CLEAR)) / asks.length;
      const front = scored.filter((x) => scored[0].n - x.n < need).map((x) => x.r).sort((a, b) => a.cost.total - b.cost.total);
      if (front.length < from.length) return { run: front[0], by: "taste" };
    }
    const level = cheap.filter((r) => r.cost.total - cheap[0].cost.total < cheap[0].cost.total * CLOSE);
    if (level.length > 1) {
      const easy = [...level].sort((a, b) => strain(a) - strain(b) || a.cost.total - b.cost.total)[0];
      if (easy !== cheap[0]) return { run: easy, by: "ease" };
    }
    return { run: cheap[0], by: "money" };
  };

  const first = choose(pool);
  const win = first.run;
  const nouns = list(picked.map((m) => MATTER[m].noun));
  const through = !any ? skipped : bad.get(win.id)!.length ? ` It still struggles with ${woes(bad.get(win.id)!)}.${skipped}` : ` It gets through everything on the way.${skipped}`;

  if (win.mine) {
    const next = [...news].sort((a, b) => a.cost.total - b.cost.total)[0];
    const gap = next.cost.total - win.cost.total;
    const same = Math.abs(gap) < next.cost.total * CLOSE;
    if (gap <= 0 && !same) return { winner: "mine", head: "Keep your car, even though it is not the cheapest", say: `${The(next)} would cost about ${monthly(-gap, years)} a month less, but ${bad.get(next.id)!.length ? `it struggles with ${woes(bad.get(next.id)!)}` : `yours does better on ${nouns || "the rest of your life"}`}.` };
    const rivals = news.filter((r) => bad.get(r.id)!.length > least);
    return {
      winner: "mine",
      head: same ? "Keep your car. A new one gains you very little" : `Keep your car. It saves you about ${monthly(gap, years)} a month`,
      say: `${same ? `The ${next.short}, the cheapest new one here, would cost about the same over ${years} years.` : `That is next to the ${next.short}, the cheapest new one here, and it adds up to ${money(gap)} over ${years} years.`}${through}${rivals.length === news.length && any ? " None of the new ones does as well." : ""} One big repair could ${same ? "tip it" : "eat into that"}, so get it checked over.`,
    };
  }

  // Yours is fine until something specific happens. That is worth knowing.
  if (mine && !mine.crammed) {
    const i = mine.judged.findIndex((j) => j.level === 0);
    const when = i < 0 ? null : moments[i];
    if (when && when.month >= 12) {
      const saved = win.path[when.month] - mine.path[when.month];
      if (saved > 1000) return {
        winner: win.id,
        head: `Keep your car until ${eventById.get(when.id)!.until}, then get the ${win.short}`,
        say: `Yours is fine until year ${when.year}, and waiting saves you about ${money(Math.round(saved / 100) * 100)} by then. After that it struggles with ${eventById.get(when.id)!.noun}.${bad.get(win.id)!.length ? "" : ` ${The(win)} does not.`}`,
      };
    }
  }

  const others = pool.filter((r) => r !== win);
  const gapTo = (r: Run) => r.cost.total - win.cost.total;
  const keep = mine && mine.cost.total < win.cost.total ? ` Keeping your car would save about ${monthly(-gapTo(mine), years)} a month${bad.get("mine")!.length > least ? `, but it struggles with ${woes(bad.get("mine")!)}` : ""}.` : "";

  if (first.by === "only") {
    const cheaper = news.filter((r) => r !== win && r.cost.total < win.cost.total * (1 - CLOSE)).sort((a, b) => a.cost.total - b.cost.total)[0];
    const second = [...runs].filter((r) => r !== win && !r.mine).sort((a, b) => bad.get(a.id)!.length - bad.get(b.id)!.length || a.cost.total - b.cost.total)[0];
    return {
      winner: win.id,
      head: least ? `Nothing here gets through all of it. The ${win.short} comes closest` : `Only the ${win.short} gets through all of it`,
      say: `${least ? `It struggles only with ${woes(bad.get(win.id)!)}. ` : ""}${cheaper ? `${The(cheaper)} would cost about ${monthly(win.cost.total - cheaper.cost.total, years)} a month less, but it struggles with ${woes(bad.get(cheaper.id)!)}.` : second ? `${The(second)} struggles with ${woes(bad.get(second.id)!)}${second.cost.total > win.cost.total * (1 + CLOSE) ? ", and costs more too" : ""}.` : ""}${keep}`,
    };
  }
  if (first.by === "taste") {
    const cheap = others.filter((r) => !r.mine).sort((a, b) => a.cost.total - b.cost.total)[0];
    const more = cheap ? -gapTo(cheap) : 0;
    return { winner: win.id, head: `For ${nouns}, ${any ? "through all of this, " : ""}it is the ${win.short}`, say: `${cheap ? (Math.abs(more) < win.cost.total * CLOSE ? `It costs about the same as ${the(cheap)}.` : more > 0 ? `It costs about ${monthly(more, years)} a month more than ${the(cheap)}.` : "It is also the cheapest of the new ones to live with.") : ""}${through}${keep}`.trim() };
  }
  const next = others.filter((r) => !r.mine)[0];
  if (first.by === "ease" || (next && gapTo(next) < win.cost.total * CLOSE)) {
    return { winner: win.id, head: `Too close to call on money, so lean toward the ${win.short}`, say: `${next ? `It costs about the same as ${the(next)} over ${years} years${strain(win) < strain(next) ? ", and has an easier time with your life" : ", so drive both"}.` : ""}${through}${keep}`.trim() };
  }
  return {
    winner: win.id,
    head: any ? (least ? `The ${win.short} comes closest, for the least money` : `The ${win.short} gets through all of it for the least`) : `The ${win.short} costs the least to live with`,
    say: `${next ? `It saves you about ${monthly(gapTo(next), years)} a month next to ${the(next)}.` : ""}${least ? through : skipped}${keep}`.trim(),
  };
}
