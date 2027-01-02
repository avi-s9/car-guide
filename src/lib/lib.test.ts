import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CARS, byId, gripeWords, withDelivery } from "./cars.ts";
import { QUESTIONS, decodeAnswers, encodeAnswers } from "./quiz.ts";
import { neverWhy, profileFrom, rank, ruledOut, versus, whyNo, whyYes } from "./match.ts";
import { ASKS, blank, changes, finderHash, finderProfile, fitting, readFinder, reasons, shortlist, type Found } from "./finder.ts";
import { PLATES, plateFor } from "./plates.ts";
import { compareHash, readCompare } from "./compare.ts";
import { USUAL, burnOf, costsOf } from "./costs.ts";
import { ending } from "./ending.ts";
import { EVENTS } from "./events.ts";
import { deal, freshMine, lifeHash, lifeStart, live, readLife, type Life } from "./life.ts";
import { MATTERS, headline, mattersFrom, shades, type Matter } from "./priorities.ts";
import { STEPS, plan, questions, report, type Found as Seen } from "./inspect.ts";
import { betterYear, leadHash, readLead, readListing, tidyRecalls, verdict, type UsedFile } from "./used.ts";
import { DECADES, DECK, decadeOf } from "./deck.ts";
import { ALL_FEATURES, ENDS, FEATURES, appeal, duo, duoHash, echo, packTaste, placeOf, proof, readTaste, shared, showing, tasteFrom, tasteHash, tidyName, unpackTaste, versusHash } from "./taste.ts";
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

const plain: Life = { cars: ["honda-civic", "toyota-rav4", "tesla-model-y"], mine: null, events: [], years: 5, miles: 15000, people: 2, gas: USUAL.gas, power: USUAL.power, loan: true, plug: true, matters: [] };

test("an uneventful five years costs the same as the comparison page says", () => {
  for (const c of CARS.filter((x) => burnOf(x))) {
    const [r] = live({ ...plain, cars: [c.id] }).runs, page = costsOf(c, USUAL);
    assert.deepEqual(r.cost.lines, page.lines, c.id);
    assert.equal(r.cost.total, page.total);
    assert.ok(Math.abs(r.path[60] - page.total) < 1, "the drive ends on the total in the table");
    assert.ok(r.span[0] < r.cost.total && r.cost.total < r.span[1]);
  }
});

test("every event changes the cost or how well some car copes, and always has something to say", () => {
  for (const e of EVENTS) {
    const levels = new Set<number>();
    let moved = false;
    for (const c of CARS.filter((x) => burnOf(x))) {
      const base = live({ ...plain, cars: [c.id], people: 3 }).runs[0], r = live({ ...plain, cars: [c.id], people: 3, events: [{ id: e.id, year: 2 }] }).runs[0];
      const j = r.judged[0];
      levels.add(j.level);
      if (Math.abs(r.cost.total - base.cost.total) >= 300) moved = true;
      assert.ok(j.why && j.says && j.says.length <= 48, `${e.id} ${c.id}: ${j.says}`);
      assert.ok(!/undefined|NaN|null/.test(j.why + j.says), `${e.id} ${c.id}: ${j.why}`);
    }
    assert.ok(moved || levels.size > 1, e.id);
  }
});

test("the ending always reads properly and never picks a car that struggles more than another", () => {
  let s = 5;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ok = CARS.filter((x) => burnOf(x)), heads = new Set<string>();
  for (let i = 0; i < 4000; i++) {
    const cars = [...new Set(Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => ok[Math.floor(rnd() * ok.length)].id))];
    const mine = rnd() < 0.5 ? freshMine((["small", "sedan", "csuv", "truck", "sport", "van"] as const)[Math.floor(rnd() * 6)], (["g", "h", "e"] as const)[Math.floor(rnd() * 3)], 2000 + Math.floor(rnd() * 26)) : null;
    const years = 3 + Math.floor(rnd() * 6);
    const life: Life = { ...plain, cars, mine, years, people: 1 + Math.floor(rnd() * 6), events: rnd() < 0.15 ? [] : deal(years, rnd), matters: MATTERS.filter(() => rnd() < 0.15).slice(0, 3) };
    const told = live(life), end = ending(told)!;
    assert.ok(!/undefined|NaN|null|\$-|\$0 | {2}/.test(end.head + end.say), `${end.head} | ${end.say}`);
    const bad = (id: string) => { const r = told.runs.find((x) => x.id === id)!; return r.judged.filter((j) => j.level === 0).length + (r.crammed ? 1 : 0); };
    if (end.winner && !end.head.startsWith("Keep your car until")) assert.equal(bad(end.winner), Math.min(...told.runs.map((r) => bad(r.id))));
    heads.add(end.head.split(" ").slice(0, 3).join(" "));
    const back = readLife(lifeHash(life))!;
    assert.ok(back.whole);
    assert.deepEqual(back.life, life);
  }
  assert.ok(heads.size > 8);
});

test("a paid-off car usually wins on money, and life can change that", () => {
  const mine = freshMine("sedan", "g", 2017);
  assert.equal(ending(live({ ...plain, mine }))!.winner, "mine");
  const coupe = freshMine("sport", "g", 2015);
  const e = ending(live({ ...plain, cars: ["toyota-rav4"], mine: coupe, events: [{ id: "baby", year: 3 }] }))!;
  assert.match(e.head, /^Keep your car until the baby arrives, then get the RAV4$/);
});

test("what someone cares about only counts when every car has a figure, and the ending says so", () => {
  const mine = freshMine("csuv", "g", 2018);
  const e = ending(live({ ...plain, mine, matters: ["safety"] }))!;
  assert.doesNotMatch(e.head, /crash safety/);
  assert.match(e.say, /no crash safety figure for your car, so that did not count/);
  assert.match(ending(live({ ...plain, matters: ["comfort"], cars: ["honda-civic", "lexus-es"] }))!.head, /^For comfort, through this, it is the ES$|^For comfort, it is the ES$/);
});

test("life links refuse junk", () => {
  assert.equal(readLife("#lifeboat"), null);
  assert.deepEqual(readLife("#life"), { life: { cars: [] }, whole: false });
  assert.deepEqual(readLife(lifeStart(["honda-civic"], 4)), { life: { cars: ["honda-civic"], people: 4 }, whole: false });
  const o = readLife("#life?cars=nope,honda-civic,honda-civic,toyota-mirai&is=baby.2,baby.3,zap.1,dog.9&years=99&miles=x&people=-1&own=boat_g_1&gas=&for=cost,zzz")!.life;
  assert.deepEqual(o, { cars: ["honda-civic"], mine: null, events: [{ id: "baby", year: 2 }], years: 5, miles: 15000, people: 2, gas: USUAL.gas, power: USUAL.power, loan: true, plug: true, matters: ["cost"] });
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

const USED = (JSON.parse(readFileSync(new URL("../data/used.json", import.meta.url), "utf8")) as UsedFile).cars;
const used = (id: string) => USED.find((c) => c.id === id)!;

test("used-car data is complete enough to trust", () => {
  assert.equal(new Set(USED.map((c) => c.id)).size, USED.length);
  for (const c of USED) {
    assert.ok(!c.now || byId.has(c.now), `${c.id} points at a new car`);
    for (const y of c.years) {
      assert.ok(y.f.length && y.n > 0 && y.y >= 2008 && y.y <= 2025, `${c.id} ${y.y}`);
      assert.ok(y.i == null || (y.i > 0 && y.i < 3000), `${c.id} ${y.y} rate`);
      assert.ok(!y.m || y.m[0] < y.m[1], `${c.id} ${y.y} mileage`);
      assert.ok(!y.g || (y.g[0] >= 8 && y.g[1] <= 65), `${c.id} ${y.y} mpg ${y.g}`);
      const v = verdict(c, y.y);
      assert.ok(v.head && !/undefined|null|NaN/.test(v.head + v.more), `${c.id} ${y.y} verdict`);
    }
  }
});
test("a listing title is read the way a person would", () => {
  const read = (t: string) => { const l = readListing(t, USED); return [l.car?.id ?? null, l.year, l.miles, l.price]; };
  assert.deepEqual(read("2017 Honda CR-V EX-L, 62k miles, $18,500"), ["honda-cr-v", 2017, 62000, 18500]);
  assert.deepEqual(read("2014 Jeep Grand Cherokee Limited 4x4 - $12900"), ["jeep-grand-cherokee", 2014, null, 12900]);
  assert.deepEqual(read("chevy silverado 1500 '18 88,000 mi"), ["chevrolet-silverado-1500", 2018, 88000, null]);
  assert.deepEqual(read("Ford F-150 2019"), ["ford-f-150", 2019, null, null]);
  assert.deepEqual(read("2012 Ford F350 diesel 140k"), ["ford-f-250-f-350", 2012, 140000, null]);
  assert.deepEqual(read("2016 BMW 328i xDrive $14.5k"), ["bmw-3-series", 2016, null, 14500]);
  assert.deepEqual(read("2018 mazda 3 hatchback"), ["mazda3", 2018, null, null]);
  assert.deepEqual(read("2013 Chrysler Town & Country"), ["chrysler-town-country", 2013, null, null]);
  assert.deepEqual(read("2021 Toyota Corolla Cross"), ["toyota-corolla-cross", 2021, null, null]);
  assert.deepEqual(read("nice couch"), [null, null, null, null]);
  for (const c of USED) assert.equal(readListing(`2015 ${c.name}`, USED).car?.id, c.id, c.name);
});
test("the better year really is better, and near", () => {
  assert.equal(betterYear(used("honda-cr-v"), 2017)?.y, 2016);
  for (const c of USED) for (const y of c.years) {
    const b = betterYear(c, y.y);
    if (b) assert.ok(b.i! <= y.i! * 0.65 && Math.abs(b.y - y.y) <= 4 && b.i! < 110);
  }
});
test("case file links survive a round trip, and broken ones do not crash", () => {
  const lead = { id: "honda-cr-v", year: 2017, miles: 62000, price: null };
  assert.deepEqual(readLead(leadHash(lead)), { at: "case", lead });
  assert.deepEqual(readLead(leadHash(lead, "check")), { at: "check", lead });
  assert.deepEqual(readLead("#used"), { at: "wall" });
  assert.equal(readLead("#used-"), null);
  assert.deepEqual(readLead("#used-honda-cr-v-2017?miles=banana&price=-4"), { at: "case", lead: { ...lead, miles: null } });
});
test("recalls are deduplicated, newest first, with do-not-drive ones on top", () => {
  const r = (NHTSACampaignNumber: string, ReportReceivedDate: string, parkIt = false) => ({ NHTSACampaignNumber, ReportReceivedDate, parkIt, parkOutSide: false, Component: "STEERING:GEAR", Summary: "THE GEAR MAY BREAK. STOP.", Consequence: "", Remedy: "Dealers will replace it." });
  const got = tidyRecalls([r("A", "01/02/2018"), r("B", "03/01/2020"), r("A", "01/02/2018"), r("C", "01/01/2010", true)]);
  assert.deepEqual(got.map((x) => x.id), ["C", "B", "A"]);
  assert.equal(got[2].when, "February 2018");
  assert.equal(got[2].what, "The gear may break. Stop.");
});
test("the inspection puts this car's trouble in view and knows when to leave", () => {
  const c = used("honda-cr-v"), steps = plan(c, 2017);
  assert.equal(steps.length, STEPS.length);
  assert.ok(steps.find((s) => s.id === "cold")?.why);
  const all = (f: Seen) => Object.fromEntries(steps.map((s) => [s.id, { found: f }]));
  assert.equal(report(steps, all("ok")).head, "You found nothing wrong");
  assert.equal(report(steps, {}).head, "Too early to say");
  assert.match(report(steps, { ...all("ok"), stop: { found: "bad" as const } }).head, /^1 problem /);
  assert.match(report(steps, { ...all("ok"), flood: { found: "bad" as const } }).head, /Walk away/);
  assert.ok(questions(c, { id: c.id, year: 2017, miles: 90000, price: null }, 7).some((q) => /7 recalls/.test(q)));
});

const react = (want: string[], pass: string[]) => tasteFrom(packTaste(DECK.map((c) => (want.includes(c.id) ? 3 : pass.includes(c.id) ? 1 : 2))))!;
const BOXY = react(["volvo-240", "fj40", "telluride", "gti"], ["cybertruck", "countach", "e-type", "model-s", "ds", "aztek"]);
const CURVY = react(["e-type", "911", "miata", "ds", "model-s"], ["h2", "ram", "cybertruck", "telluride", "fj40", "aztek"]);
const ANY = { budget: Infinity, seats: 1 };
test("the deck is three cars from each decade, in an order links can rely on", () => {
  for (const d of DECADES) assert.equal(DECK.filter((c) => decadeOf(c) === d).length, 3);
  assert.equal(DECK.map((c) => c.id).join(" "), "ds bel-air beetle e-type continental mustang 911 trans-am fj40 gti volvo-240 countach miata ls400 ram aztek h2 prius soul model-s challenger telluride ioniq5 cybertruck");
});
test("a taste survives its link, and a broken one does not crash", () => {
  const r = DECK.map((_, i) => i % 4);
  assert.deepEqual(unpackTaste(packTaste(r)), r);
  assert.equal(unpackTaste("000000000000"), null);
  assert.equal(unpackTaste("zz"), null);
  const sam = { taste: BOXY, name: "Zoë O'Neil-2" }, kim = { taste: CURVY, name: "" };
  assert.deepEqual(readTaste(tasteHash(BOXY.code, sam.name)), { at: "taste", who: sam });
  assert.deepEqual(readTaste(versusHash(sam)), { at: "drivein", rival: sam });
  assert.deepEqual(readTaste(duoHash(sam, kim)), { at: "duo", a: sam, b: kim });
  assert.deepEqual(readTaste(duoHash(kim, sam)), { at: "duo", a: kim, b: sam });
  assert.deepEqual(readTaste("#drive-in"), { at: "drivein", rival: null });
  for (const bad of ["#taste-", "#taste-123", "#duo-1~-2~", "#taste-000000000000~x"]) assert.equal(readTaste(bad), null);
  assert.equal(readTaste(`#taste-${BOXY.code}~%E0%A4%A`)?.at, "taste");
  assert.equal(tidyName("<b>Sam</b> https://x.y and more"), "bSamb httpsxy ".trim());
});
test("new cars follow the reactions", () => {
  const mean = (t: typeof BOXY, k: "boxy" | "rugged") => showing(t, ANY).reduce((s, c) => s + c[k], 0) / 6;
  assert.ok(mean(BOXY, "boxy") > 2.5 && mean(CURVY, "boxy") < 1.5);
  for (const t of [BOXY, CURVY]) for (const c of showing(t, { budget: 45000, seats: 5 })) {
    assert.ok(withDelivery(c) <= 45000 && c.seats >= 5);
    const e = echo(c, t);
    if (e) assert.ok(t.wanted.includes(e.car) && e.how.length);
  }
  for (const p of proof(BOXY)) assert.match(p.text, /^(wanted|passed on) [3-6] of the 6 /);
});
test("every poster can be reached, and each one's description matches the pull behind it", () => {
  const seen = new Map<string, number>();
  let n = 7;
  const roll = () => ((n = (n * 48271) % 2147483647) / 2147483647 - 0.5) * 2;
  const mid = (k: keyof typeof ENDS) => DECK.reduce((s, c) => s + c.is[k], 0) / DECK.length;
  const keys = Object.keys(ENDS) as (keyof typeof ENDS)[], mids = keys.map(mid);
  for (let i = 0; i < 1500; i++) {
    const w = keys.map(() => roll() + roll());
    const t = tasteFrom(packTaste(DECK.map((c) => { const s = keys.reduce((a, k, j) => a + w[j] * (c.is[k] - mids[j]), 0); return s > 1 ? 3 : s < -0.6 ? 1 : 2; })))!;
    seen.set(t.feature.slug, (seen.get(t.feature.slug) ?? 0) + 1);
    const [top] = Object.entries(t.feature.like).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    if (top) assert.ok(t.pull[top[0] as "boxy"] * top[1] > -0.05, `${t.feature.slug} against ${top[0]}`);
  }
  for (const f of FEATURES) assert.ok((seen.get(f.slug) ?? 0) >= 30, `${f.slug} ${seen.get(f.slug)}`);
  assert.equal(tasteFrom(packTaste(DECK.map(() => 3)))!.feature.slug, "easy-crowd");
  assert.equal(tasteFrom(packTaste(DECK.map(() => 1)))!.feature.slug, "tough-crowd");
  assert.equal(new Set(ALL_FEATURES.map((f) => f.slug)).size, ALL_FEATURES.length);
});
test("two tastes: agreement counts add up, and shared picks suit both", () => {
  const same = duo(BOXY, BOXY);
  assert.equal(same.same, 24); assert.equal(same.fights.length, 0); assert.equal(same.title, "Buddy movie");
  const d = duo(BOXY, CURVY);
  for (const f of d.fights) assert.ok((f.fan ? CURVY : BOXY).wanted.includes(f.car) && (f.fan ? BOXY : CURVY).passed.includes(f.car));
  for (const c of shared(BOXY, CURVY, ANY)) assert.ok(placeOf(c, BOXY) <= 130 && placeOf(c, CURVY) <= 130, c.id);
});
test("taste reorders a shortlist without breaking limits, and old links are untouched", () => {
  const plain = readFinder("#f-4.2.....")!;
  assert.equal(plain.taste, undefined);
  const f = { ...plain, taste: CURVY.code };
  assert.deepEqual(readFinder(finderHash(f)), f);
  assert.equal(readFinder("#f-4.2.....~123")?.taste, undefined);
  const a = shortlist(plain).picks, b = shortlist(f).picks;
  const mean = (x: typeof a) => x.reduce((s, r) => s + appeal(r.car, CURVY), 0) / x.length;
  assert.ok(mean(b) > mean(a));
  for (const r of b) assert.deepEqual(ruledOut(r.car, finderProfile(f).need), []);
});
