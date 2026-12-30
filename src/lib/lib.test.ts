import { test } from "node:test";
import assert from "node:assert/strict";
import { CARS, byId, withDelivery } from "./cars.ts";
import { QUESTIONS, decodeAnswers, encodeAnswers } from "./quiz.ts";
import { neverWhy, profileFrom, rank, ruledOut, versus, whyNo, whyYes } from "./match.ts";
import { PLATES, plateFor } from "./plates.ts";
import { compareHash, readCompare } from "./compare.ts";
import { USUAL, costsOf, verdict } from "./costs.ts";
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
  const rav = { ...byId.get("toyota-rav4")!, powers: ["g" as const], price: 37776, delivery: 1600 };
  const year = costsOf(rav, { ...USUAL, gas: 4.152 }).total / 5;
  assert.ok(Math.abs(year - 12863) < 1290, String(year));
});

test("a car's own EPA figure replaces the average, for the version that is priced", () => {
  const base = byId.get("toyota-corolla")!;
  const at = (over: Partial<typeof base>) => costsOf({ ...base, ...over }, USUAL);
  assert.equal(at({ pricedMpg: 35 }).lines.fuel, Math.round((75000 / 35) * 3.32 / 100) * 100);
  assert.ok(at({ pricedMpg: 35 }).ownFuel);
  assert.ok(!at({ mpg: 50 }).ownFuel, "the best version's mileage is not used");
  assert.ok(at({ pricedMpg: 35, fuel: "p" }).lines.fuel! > at({ pricedMpg: 35 }).lines.fuel!);
  assert.equal(at({ powers: ["e"], pricedKwh: 30 }).lines.fuel, 4100);
});

test("the verdict calls small gaps a tie and never crowns a car with a missing cost", () => {
  const say = (...ids: string[]) => { const cars = ids.map((i) => byId.get(i)!); return verdict(cars, cars.map((c) => costsOf(c, USUAL))); };
  assert.match(say("toyota-corolla", "bmw-m5")!.head, /Corolla costs the least/);
  assert.match(say("toyota-corolla", "nissan-sentra")!.head, /Too close/);
  assert.equal(say("toyota-mirai", "bmw-m5"), null);
});
