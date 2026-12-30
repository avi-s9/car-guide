import { test } from "node:test";
import assert from "node:assert/strict";
import { CARS, byId, gripeWords, withDelivery } from "./cars.ts";
import { QUESTIONS, decodeAnswers, encodeAnswers } from "./quiz.ts";
import { neverWhy, profileFrom, rank, ruledOut, versus, whyNo, whyYes } from "./match.ts";
import { ASKS, blank, changes, finderHash, finderProfile, fitting, readFinder, reasons, shortlist, type Found } from "./finder.ts";
import { PLATES, plateFor } from "./plates.ts";
import { compareHash, readCompare } from "./compare.ts";
import { USUAL, costsOf } from "./costs.ts";
import { MATTERS, headline, mattersFrom, shades, type Matter } from "./priorities.ts";
import { applyTweaks, understand } from "./refine.ts";

/** Every single-answer change around many starting points, without the full 200,000. */
function* people(n: number) {
  let s = 11;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) yield QUESTIONS.map((q) => Math.floor(rnd() * q.options.length));
}

test("budget and seats are respected unless we say otherwise", () => {
  for (const a of people(1500)) {
    const p = profileFrom(a);
    const r = rank(p);
    assert.ok(r.best, "always a best match");
    for (const pick of [r.best, r.wildcard, ...r.blindSpots]) {
      if (!pick) continue;
      assert.ok(pick.car.seats >= p.need.seats);
      if (!r.relaxed.includes("budget")) assert.ok(withDelivery(pick.car) <= p.need.budget);
      assert.equal(pick.out.length, 0);
    }
  }
});

test("picks never repeat, and every one has something to say for and against", () => {
  for (const a of people(1500)) {
    const r = rank(profileFrom(a), "toyota-rav4");
    const ids = [r.best, r.wildcard, r.never, ...r.blindSpots].filter(Boolean).map((x) => x!.car.id);
    assert.equal(new Set(ids).size, ids.length, ids.join());
    assert.ok(!r.blindSpots.some((b) => b.car.popular || b.car.id === "toyota-rav4"));
    for (const b of r.blindSpots) assert.ok(whyNo(b.car, r.profile).length);
    assert.ok(neverWhy(r.never.car, r.profile).length > 10);
  }
});

test("results are varied and every plate can be won", () => {
  const best = new Map<string, number>(), plates = new Set<string>();
  for (const a of people(4000)) {
    const p = profileFrom(a);
    const id = rank(p).best!.car.id;
    best.set(id, (best.get(id) ?? 0) + 1);
    plates.add(plateFor(p.weights).slug);
  }
  assert.equal(plates.size, PLATES.length);
  assert.ok(best.size > 70);
  assert.ok(Math.max(...best.values()) < 4000 * 0.1);
});

test("links survive a round trip and junk is refused", () => {
  const a = QUESTIONS.map((q) => q.options.length - 1);
  assert.deepEqual(decodeAnswers(encodeAnswers(a)), a);
  assert.equal(decodeAnswers("999999999"), null);
  assert.equal(decodeAnswers("0"), null);
  for (const p of PLATES) assert.ok(p.tag.length <= 8);
});

test("typed details are understood", () => {
  const keys = (s: string) => understand(s).map((t) => t.label);
  assert.deepEqual(keys("bad knees and under $35k"), ["Up to $35,000", "Easy to get in and out of"]);
  assert.deepEqual(keys("no Teslas, no SUVs"), ["No SUVs", "No Tesla"]);
  assert.deepEqual(keys("we need seven seats"), ["Seats 7 or more"]);
  assert.deepEqual(keys("not electric"), ["Not electric-only"]);
  assert.deepEqual(keys("I like Toyota"), []);
  const p = applyTweaks(profileFrom(QUESTIONS.map(() => 0)), understand("bad knees"));
  assert.ok(ruledOut(byId.get("mazda-mx-5-miata")!, p.need).some((x) => x.includes("low")));
});

test("comparisons state real differences", () => {
  const out = versus(byId.get("kia-carnival")!, byId.get("toyota-rav4")!);
  assert.ok(out.some((l) => l.text === "Seats 8 instead of 5" && l.good));
  assert.ok(whyYes(byId.get("toyota-sienna")!, profileFrom(QUESTIONS.map(() => 0))).length);
  assert.ok(CARS.length > 240);
});

function* buyers(n: number): Generator<Found> {
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) yield {
    picks: ASKS.map((q) => [...new Set(Array.from({ length: Math.floor(rnd() * (Math.min(q.max, 3) + 1)) }, () => Math.floor(rnd() * q.options.length)))].sort()),
    mine: rnd() < 0.5 ? [] : [CARS[Math.floor(rnd() * CARS.length)].id],
  };
}
const answer = (over: Partial<Record<(typeof ASKS)[number]["id"], number[]>>, mine: string[] = []): Found =>
  ({ picks: ASKS.map((q) => over[q.id] ?? []), mine });

test("shortlist: limits hold, or it says what it bent", () => {
  for (const f of buyers(1500)) {
    const s = shortlist(f), { need } = finderProfile(f);
    assert.ok(s.picks.length, "always something to look at: " + finderHash(f));
    assert.equal(s.relaxed.length === 0, s.count > 0, finderHash(f));
    for (const r of s.picks) {
      assert.ok(r.car.seats >= need.seats);
      assert.ok(!f.mine.includes(r.car.id));
      if (s.count) assert.deepEqual(ruledOut(r.car, need), []);
    }
    for (const c of changes(f)) assert.equal(fitting(c.found).size, c.count);
    assert.deepEqual(readFinder(finderHash(f)), f);
  }
});

test("shortlist: skipping everything works and brands are spread", () => {
  const s = shortlist(blank());
  assert.equal(new Set(s.picks.map((r) => r.car.make)).size, 5);
  assert.equal(readFinder("#f-junk"), null);
  assert.equal(readFinder("#f-1.2"), null);
});

test("shortlist: a hybrid sold mainly as gas warns about the price", () => {
  const f = answer({ fuel: [1] });
  const { check } = reasons(byId.get("hyundai-elantra")!, finderProfile(f));
  assert.ok(check[0].includes("gas version"));
  assert.ok(ruledOut(byId.get("hyundai-venue")!, finderProfile(f).need).length);
});

test("comparison links survive a round trip and drop junk", () => {
  assert.deepEqual(readCompare(compareHash(["toyota-rav4", "kia-carnival"]))!.map((c) => c.id), ["toyota-rav4", "kia-carnival"]);
  assert.deepEqual(readCompare("#compare-toyota-rav4,nope,toyota-rav4")!.map((c) => c.id), ["toyota-rav4"]);
  assert.deepEqual(readCompare("#compare"), []);
  assert.equal(readCompare("#r-0000000000"), null);
  assert.equal(readCompare("#compare-" + CARS.slice(0, 9).map((c) => c.id).join())!.length, 4);
});

test("every car gets a sane five-year cost that adds up", () => {
  for (const c of CARS) {
    const x = costsOf(c, USUAL);
    assert.equal(x.total, Object.values(x.lines).reduce<number>((s, n) => s + (n ?? 0), 0), c.id);
    assert.ok(x.lines.value! > 0 && x.worth > 0, c.id);
    assert.equal(x.lines.fuel == null, c.powers[0] === "f", c.id);
    assert.ok(costsOf(c, { ...USUAL, loan: false }).total < x.total);
  }
  // Within a tenth of AAA's own $12,863 a year for a typical car, at AAA's gas price.
  const rav = { ...byId.get("toyota-rav4")!, powers: ["g" as const], price: 37776, delivery: 1600, pricedMpg: null };
  const year = costsOf(rav, { ...USUAL, gas: 4.152 }).total / 5;
  assert.ok(Math.abs(year - 12863) < 1290, String(year));
});

test("a car's own EPA figure replaces the average, for the version that is priced", () => {
  const base = { ...byId.get("toyota-corolla")!, pricedMpg: null, fuel: null };
  const at = (over: Partial<typeof base>) => costsOf({ ...base, ...over }, USUAL);
  assert.equal(at({ pricedMpg: 35 }).lines.fuel, Math.round((75000 / 35) * 3.32 / 100) * 100);
  assert.ok(at({ pricedMpg: 35 }).ownFuel);
  assert.ok(!at({ mpg: 50 }).ownFuel, "the best version's mileage is not used");
  assert.ok(at({ pricedMpg: 35, fuel: "p" }).lines.fuel! > at({ pricedMpg: 35 }).lines.fuel!);
  assert.equal(at({ powers: ["e"], pricedKwh: 30 }).lines.fuel, 4100);
});

const zeroed = { sport: 0, lux: 0, rugged: 0, quirk: 0, thrift: 0, space: 0, compact: 0, green: 0, haul: 0 };
const lineup = (...ids: string[]) => ids.map((id) => ({ car: byId.get(id)!, cost: costsOf(byId.get(id)!, USUAL) }));

test("mileage names its source and suits what the car runs on", () => {
  for (const c of CARS) {
    if (c.mpg || c.range || c.pricedMpg || c.pricedKwh) assert.ok(c.ecoSrc && c.ecoYear, c.id);
    if (c.mpg) assert.ok(c.mpg >= 10 && c.mpg <= 60 && c.powers.some((p) => "ghp".includes(p)), c.id);
    if (c.range) assert.ok(c.range >= 9 && c.range <= 520 && c.powers.some((p) => "ep".includes(p)), c.id);
    if (c.pricedMpg) assert.ok(c.pricedMpg <= c.mpg! && c.powers[0] !== "e", c.id);
    if (c.pricedKwh) assert.ok("ep".includes(c.powers[0]), c.id);
  }
});

test("the headline answers what someone cares about", () => {
  const four = lineup("toyota-prius", "kia-telluride", "bmw-m5", "tesla-model-y");
  const head = (...m: Matter[]) => headline(four, m)!.head;
  assert.match(head(), /Prius is the cheapest to own, by about \$\d/);
  assert.match(head("fun"), /^For fun, it is the BMW M5$/);
  assert.match(head("room"), /Telluride/);
  assert.match(headline(four, ["fun"])!.say, /a month more to own than the Prius/);
  assert.match(headline(four, ["safety"])!.say, /no crash rating for the Telluride and the M5/);
  assert.match(headline(lineup("toyota-corolla", "nissan-sentra"), [])!.head, /about the same/);
  assert.doesNotMatch(headline(lineup("toyota-mirai", "bmw-m5"), [])!.head, /cheapest/);
  assert.equal(headline(lineup("toyota-prius"), []), null);
});

test("every pairing and priority gets a clean sentence", () => {
  const some = CARS.filter((_, i) => i % 9 === 0);
  for (const a of some) for (const b of some) if (a !== b) for (const m of [[], ...MATTERS.map((x) => [x]), ["cost", "room"], ["fuel", "fun", "safety"]] as Matter[][]) {
    const h = headline(lineup(a.id, b.id), m)!;
    assert.ok(h.head && !/undefined|NaN|null|\$0 |-\d+ a month/.test(h.head + h.say), `${a.id} ${b.id} ${m}: ${h.head} ${h.say}`);
  }
});

test("quiz answers become priorities, and shading ignores near ties", () => {
  assert.deepEqual(mattersFrom({ ...zeroed, sport: 9, thrift: 6, lux: 1 }), ["fun", "cost"]);
  assert.deepEqual(mattersFrom(zeroed), []);
  assert.deepEqual(shades([100, 200, null], true, (m) => m * 0.4), [1, -1, 0]);
  assert.ok(shades([30, 41, 126], true, (m) => m * 0.4)[1] < 0.3, "one expensive car does not hide the gap between the others");
  assert.ok(shades([100, 102], true, (m) => m * 0.4).every((n) => Math.abs(n) < 0.15));
});

test("owner complaints: honest words, a nudge and never a limit", () => {
  const have = CARS.filter((c) => c.gripes);
  assert.ok(have.length > 110);
  for (const c of have) assert.ok(gripeWords(c.gripes!) && !/undefined|NaN/.test(gripeWords(c.gripes!)), c.id);
  // Same name, different car: the old one's record must not follow it.
  for (const id of ["dodge-charger", "jeep-cherokee", "toyota-c-hr", "kia-k4", "kia-sportage"]) assert.equal(byId.get(id)!.gripes, null, id);
  assert.equal(byId.get("ford-f-150")!.gripes!.covers, "all F-Series pickups");

  const calm = answer({ matters: [7] }), any = answer({});
  assert.equal(fitting(calm).size, fitting(any).size);
  assert.deepEqual(readFinder(finderHash(calm)), calm);
  const mean = (f: Found) => { const g = shortlist(f).picks.flatMap((r) => r.car.gripes?.index ?? []); return g.reduce((a, b) => a + b, 0) / g.length; };
  assert.ok(mean(calm) < 80, String(mean(calm)));
  const { check } = reasons(byId.get("honda-prologue")!, finderProfile(calm));
  assert.ok(check.some((x) => x.startsWith("Owner complaints: about 20 times the average, most often about steering")), check.join("; "));
});

test("owner complaints lead the comparison only when picked and clearly apart", () => {
  const say = (ids: string[]) => headline(lineup(...ids), ["owners"])!;
  assert.match(say(["toyota-camry", "honda-accord"]).head, /^For fewer owner complaints, it is the Toyota Camry$/);
  assert.match(say(["toyota-camry", "toyota-corolla"]).head, /little between them/);
  assert.match(say(["toyota-camry", "honda-accord", "kia-k4"]).say, /no complaint record for the K4/);
  assert.deepEqual(mattersFrom(zeroed, false, true), ["owners"]);
});
