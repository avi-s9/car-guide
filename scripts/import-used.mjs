// Builds src/data/used.json: every used model and year, how its owners' complaints compare, and what they say.
// 1. Download lemon-index-by-year.csv from https://lemonindex.com/data/ (CC BY 4.0) and vehicles.csv from https://www.fueleconomy.gov/feg/download.shtml
// 2. node scripts/import-used.mjs <by-year file> <vehicles file> <folder for NHTSA downloads>
// Complaint records come from api.nhtsa.gov and are kept in that folder, so a second run only works things out again.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { gunzipSync, gzipSync } from "node:zlib";
import { NOW, RULES, SHAPE, SKIP } from "./used-models.mjs";

const [, , BY_YEAR, VEHICLES, CACHE] = process.argv;
const FROM = 2008, TO = 2025;
const root = new URL("..", import.meta.url);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const split = (l) => [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map((m) => m[1].replace(/^"|"$/g, "").replace(/""/g, '"')).slice(0, -1);
const table = (file) => {
  const [head, ...rows] = readFileSync(file, "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("#")).map(split);
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
};
mkdirSync(CACHE, { recursive: true });

/* ---------- NHTSA ---------- */

// curl, because it follows the same proxy and certificate settings as everything else here.
const run = promisify(execFile);
async function get(url) {
  for (let t = 0; t < 4; t++) {
    try {
      const { stdout } = await run("curl", ["-s", "--compressed", "-m", "90", url], { maxBuffer: 2e8 });
      const d = JSON.parse(stdout);
      if (Array.isArray(d.results)) return d.results;
    } catch { /* try again */ }
    await new Promise((r) => setTimeout(r, 1500 * (t + 1)));
  }
  throw new Error(`gave up on ${url}`);
}
async function pool(jobs, size, work) {
  let i = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (i < jobs.length) await work(jobs[i++]); }));
}
const kept = async (name, make) => {
  const file = `${CACHE}/${name}.json.gz`;
  if (existsSync(file)) return JSON.parse(gunzipSync(readFileSync(file)));
  const d = await make();
  writeFileSync(file, gzipSync(JSON.stringify(d)));
  return d;
};
/** Every name NHTSA has complaints under, for one make and year. It hands them out in short pages. */
const namesOf = (make, year) => kept(`names-${slug(make)}-${year}`, async () => {
  const all = new Set();
  for (let at = 0; ;) {
    const page = (await get(`https://api.nhtsa.gov/products/vehicle/models?modelYear=${year}&make=${encodeURIComponent(make.toLowerCase())}&issueType=c&max=100&offset=${at}`)).map((x) => x.model).filter(Boolean);
    const before = all.size;
    page.forEach((n) => all.add(n));
    if (all.size === before) return [...all];
    at += page.length;
  }
});
const complaintsOf = (make, name, year) => kept(`c-${slug(make)}-${slug(name)}-${year}`, async () =>
  (await get(`https://api.nhtsa.gov/complaints/complaintsByVehicle?make=${encodeURIComponent(make.toLowerCase())}&model=${encodeURIComponent(name)}&modelYear=${year}`))
    .map((c) => ({ id: c.odiNumber, filed: c.dateComplaintFiled, parts: c.components, text: c.summary })));

/* ---------- Which cars ---------- */

const makeOf = (n) => ["Mercedes-Benz", "Land Rover"].find((m) => n.startsWith(m)) ?? (n.startsWith("Mazda") ? "Mazda" : n.split(" ")[0]);
const modelOf = (n) => (/^Mazda\d/.test(n) ? n : n.slice(makeOf(n).length + 1));
const scores = table(BY_YEAR).filter((r) => +r.model_year >= FROM && +r.model_year <= TO && !SKIP.includes(r.model));
const families = [...new Set(scores.map((r) => r.model))];
const shape = new Map(Object.entries(SHAPE).flatMap(([k, v]) => v.split(", ").map((n) => [n, k])));
const now = JSON.parse(readFileSync(new URL("src/data/cars.json", root), "utf8"));
const nowBy = new Map(now.map((c) => [c.id, c]));

const cars = families.flatMap((family) => (RULES[family] ?? [{}]).map((rule) => {
  const name = rule.name ?? family, model = modelOf(family).toUpperCase();
  const longer = families.filter((f) => makeOf(f) === makeOf(family) && modelOf(f).length > model.length).map((f) => modelOf(f).toUpperCase());
  const starts = (n, m) => n === m || n.startsWith(m + " ") || n.startsWith(m + "-");
  const id = slug(name);
  return {
    id, name, family, make: makeOf(name), model: modelOf(name), covers: rule.covers ?? null,
    cls: shape.get(family) ?? nowBy.get(id)?.cls,
    makes: rule.makes ?? [makeOf(family)],
    is: (n) => { const u = n.toUpperCase().trim(); return !u.startsWith("REDUNDANT") && (rule.re ? rule.re.test(u) : starts(u, model) && !longer.some((l) => starts(u, l))) && !rule.not?.test(u); },
    from: rule.from ?? FROM, to: rule.to ?? TO,
  };
}));
const shapeless = cars.filter((c) => !c.cls).map((c) => c.name);
if (shapeless.length) throw new Error(`no shape for ${shapeless.join(", ")}`);

/* ---------- Download ---------- */

const makes = [...new Set(cars.flatMap((c) => c.makes))];
const years = Array.from({ length: TO - FROM + 1 }, (_, i) => FROM + i);
const names = new Map();
await pool(makes.flatMap((m) => years.map((y) => [m, y])), 6, async ([m, y]) => names.set(`${m}|${y}`, await namesOf(m, y)));
const scored = new Map(scores.map((r) => [`${r.model}|${r.model_year}`, r]));
const jobs = cars.flatMap((c) => years.filter((y) => y >= c.from && y <= c.to && scored.has(`${c.family}|${y}`)).map((year) => ({
  car: c, year, score: scored.get(`${c.family}|${year}`), files: c.makes.flatMap((m) => names.get(`${m}|${year}`).filter(c.is).map((n) => [m, n])),
})));
const wanted = jobs.flatMap((j) => j.files.map(([m, n]) => [m, n, j.year]));
console.log(`${cars.length} models, ${jobs.length} model years, ${wanted.length} NHTSA names`);
let done = 0;
await pool(wanted, 8, async (w) => { await complaintsOf(...w); if (++done % 500 === 0) console.log(`${done} of ${wanted.length}`); });

/* ---------- What each pile of complaints says ---------- */

/** NHTSA's part names, which changed over the years, as the few kinds of trouble a buyer can check for. */
const PARTS = [
  ["engine", /^ENGINE/], ["transmission", /^POWER TRAIN/], ["electrical", /^(ELECTRICAL SYSTEM|HYBRID)/], ["steering", /^STEERING/], ["brakes", /^(SERVICE BRAKES|PARKING BRAKE)/],
  ["speed", /^VEHICLE SPEED/], ["suspension", /^SUSPENSION/], ["body", /^STRUCTURE/], ["glass", /^VISIBILITY/], ["fuel", /^FUEL/], ["lights", /^(EXTERIOR|INTERIOR) LIGHTING/],
  ["tires", /^(TIRES|WHEELS)/], ["airbags", /^AIR BAGS/], ["camera", /^BACK OVER/], ["autobrake", /^FORWARD COLLISION/], ["doors", /^LATCHES/], ["stability", /^(ELECTRONIC STABILITY|TRACTION)/], ["seats", /^SEATS/], ["belts", /^SEAT BELTS/], ["lane", /^LANE/],
];
const partsIn = (s) => { const found = new Set(); for (const bit of (s ?? "").split(",")) for (const [k, re] of PARTS) if (re.test(bit.trim())) found.add(k); return found; };

/** The mileage an owner gives for their own car. Warranty limits and oil-change gaps are not that. */
const NOT_ODO = /(warrant|within|every|coverage|cover|last(ed)? (for|up)|good for|supposed|expect|rated|up to|less than|under|per|over the next|or|\/|between|next|another|extra|additional|only drove|driven|drove)\s*(approx\w*\s*|about\s*)?$/i;
function odoIn(text) {
  const out = [];
  for (const m of (text ?? "").matchAll(/(?<![\d,.$])(\d{1,3},\d{3}|\d{1,3}\s?k|\d{4,6})\s*(?:miles|mi\b)/gi)) {
    if (NOT_ODO.test(text.slice(Math.max(0, m.index - 28), m.index)) || /^\s*(warrant|powertrain|or\b|per\b)/i.test(text.slice(m.index + m[0].length))) continue;
    const n = /k$/i.test(m[1]) ? parseInt(m[1]) * 1000 : +m[1].replace(/,/g, "");
    if (n >= 1000 && n <= 250000) out.push(n);
  }
  return out.length ? out[0] : null;
}

/** Two-word phrases in one complaint, once each. */
const DULL = new Set("a an the and or of to in on at for with from by is was were are be been being it its this that these those i my me we our you your he she they them their his her have has had do does did not no nor so but if then than as when while which who whom what where why how there here will would could should can may might must just also very more most some any all each every other another same such only own out up down off over under again further once after before during until about into through above below between because against am im ive dont didnt doesnt cant wont isnt wasnt told said says say get got getting go going went took take taken taking came come back one two three four five six seven eight nine ten first second third next last new old now still even ever never always since ago time times day days week weeks month months year years hour hours minute minutes am pm mile miles mileage k mi mph approximately approx around almost nearly vehicle vehicles car cars truck suv van owned owner owners contact stated consumer complaint manufacturer manufacturers dealer dealers dealership dealerships notified informed failure failures failed repair repaired repairs repairing issue issues problem problems recall recalls recalled nhtsa campaign number unknown available vin information independent mechanic service customer called call contacted case warranty part parts cost cost paid pay purchased bought buy drive driving driven drove driver like want need needed needs make made makes model due left right side front rear without however remedy updated redacted privacy act foia exemption freedom pursuant usc protected personally identifiable please know well many people safety hazard danger dangerous serious life lives family children kids accident thing something nothing anything everything happened happens happen occurred occur started start starts starting stop stopped stops stopping let see found find tried try being put while said way good bad really much fix fixed fixing cause caused causes causing reported report reports diagnosed diagnose diagnostic confirmed various speeds speed highway road traffic parked parking street home house interstate us using used use including several multiple different random randomly suddenly sudden upon received reasonable tool confirms distribution medical attention request inspection insurance company reason satisfaction program became coming america motors motor general chrysler dodge ford honda toyota hyundai kia nissan gmc chevrolet chevy jeep subaru mazda volkswagen class action illuminated warning malfunction lit amount appeared letter letters notice waiting list total loss state states police officer filed file complaints resolved unsafe unacceptable required summer winter late minor gets feel feels worked works sign far brand department deployed deploy check compartment motive comes maintenance improvement product visibility bag bags change changes changed message view hydraulic signal touring sport engaged activated sitting visit late early full fully completely possible previous prior new current currently concerned citizen ann arbor com busy began attached specific manner tech coverage input become becomes cannot city alternative similar properly working work both whole too applied enough frank fletcher fort lauderdale fwy houston http https www goodyear michelin pirelli expected estimated despite determine corporate drivers extra effort followed immediately occasions numerous separate saying telling large group".split(" "));
/** Real parts, but so general they say no more than the chart above them. */
const VAGUE = new Set("air bag|air bags|power train|fuel system|electrical system|steering wheel|braking system|brake system|passenger seat|drivers seat|seat belt|seat belts|system gasoline|door handle|engine light|light flashing|red light|engine cooling|passenger airbag|airbag light|software update|control module|cruise control|gas pedal|brake pedal|accelerator pedal|cold air|lost power|loses power|lose power|hybrid system|power reduced|straight line|brake lights|brake light|automatic transmission|wheel locked".split("|"));
const words = (t) => (t ?? "").toLowerCase().replace(/[’']/g, "").split(/[^a-z]+/);
function pairsIn(text) {
  const w = words(text), out = new Set();
  for (let i = 0; i < w.length - 1; i++) if (w[i].length > 2 && w[i + 1].length > 2 && !DULL.has(w[i]) && !DULL.has(w[i + 1]) && w[i] !== w[i + 1]) out.add(`${w[i]} ${w[i + 1]}`);
  return out;
}

const filedBy = (c) => { const m = (c.filed ?? "").match(/(\d{4})/); return m ? +m[1] : 9999; };
const everyone = new Map(), spread = new Map(), lastSeen = new Map();
let total = 0;
for (const j of jobs) {
  const byId = new Map();
  for (const [m, n] of j.files) for (const c of await complaintsOf(m, n, j.year)) byId.set(c.id, c);
  const all = [...byId.values()];
  j.n = all.length;
  j.early = all.filter((c) => filedBy(c) <= j.year + 3).length;
  j.parts = new Map(); j.pairs = new Map(); j.odo = [];
  for (const c of all) {
    for (const p of partsIn(c.parts)) j.parts.set(p, (j.parts.get(p) ?? 0) + 1);
    for (const p of pairsIn(c.text)) { j.pairs.set(p, (j.pairs.get(p) ?? 0) + 1); everyone.set(p, (everyone.get(p) ?? 0) + 1); if (lastSeen.get(p) !== j.car.family) { lastSeen.set(p, j.car.family); spread.set(p, (spread.get(p) ?? 0) + 1); } }
    const o = odoIn(c.text); if (o) j.odo.push(o);
  }
  // Phrases said once are not a pattern, and keeping them would fill the memory.
  for (const [p, n] of j.pairs) if (n < 4) j.pairs.delete(p);
  total += all.length;
}
console.log(`${total} complaints read`);

/* ---------- Do the two counts agree? ---------- */

// The Lemon Index counts complaints filed within three years of the model year. Ours should come out close. Where it does not,
// one of us is missing a version of the car, usually the hybrid, so the rate is not fair and is left blank.
const both = new Map();
for (const j of jobs) { const k = `${j.car.family}|${j.year}`; both.set(k, (both.get(k) ?? 0) + j.early); }
const OFF = 0.25, SLACK = 12;
let blanked = [];
for (const j of jobs) {
  const ours = both.get(`${j.car.family}|${j.year}`), theirs = +j.score.nhtsa_complaints;
  j.index = +j.score.lemon_index > 0 ? Math.round(+j.score.lemon_index) : null;
  if (j.index != null && Math.abs(ours - theirs) > Math.max(SLACK, OFF * Math.max(ours, theirs))) { blanked.push(`${j.car.name} ${j.year}: ${theirs} theirs, ${ours} ours`); j.index = null; }
}

/* ---------- Mileage ---------- */

const mpg = new Map();
for (const v of table(VEHICLES)) {
  if (+v.year < FROM || +v.year > TO || v.fuelType1 === "Electricity" || /Plug-in|EV/.test(v.atvType)) continue;
  const makeIs = v.make.toLowerCase();
  const say = (n) => (makeIs === "mazda" && /^\d/.test(n) ? `MAZDA${n[0]}` : makeIs === "ford" ? n.replace(/^F(\d)/, "F-$1") : n);
  for (const c of cars) if (c.makes.some((m) => m.toLowerCase() === makeIs) && (c.is(say(v.baseModel)) || c.is(say(v.model)))) {
    const k = `${c.id}|${v.year}`;
    (mpg.get(k) ?? mpg.set(k, []).get(k)).push(+v.comb08);
  }
}
const at = (sorted, q) => sorted[Math.round((sorted.length - 1) * q)];

/* ---------- Write ---------- */

/** Names of the car itself say nothing. */
const ownWords = (c) => new Set(words(`${c.make} ${c.family} ${c.name} ${modelOf(c.name)}`));
function phrases(j) {
  const own = ownWords(j.car);
  // Counted once per complaint, and several times more common here than across every car.
  // Said of several different cars, so it is a fault and not the name of a dealer, a person or a trim.
  const list = [...j.pairs].filter(([p, n]) => spread.get(p) >= 12 && !VAGUE.has(p) && n >= 5 && n / j.n >= 0.025 && n / j.n / (everyone.get(p) / total) >= 3.5 && !p.split(" ").some((w) => own.has(w)))
    .sort((a, b) => b[1] - a[1]);
  const out = [];
  for (const [p] of list) { const w = p.split(" "); if (out.length < 5 && !out.some((o) => o.split(" ").some((x) => w.includes(x)))) out.push(p); }
  return out;
}
const round5 = (n) => Math.round(n / 5000) * 5000;
const out = cars.map((c) => ({
  id: c.id, name: c.name, make: c.make, model: c.model, cls: c.cls, covers: c.covers,
  now: c.id in NOW ? NOW[c.id] : nowBy.has(c.id) ? c.id : null,
  years: jobs.filter((j) => j.car === c && j.files.length && j.n).map((j) => {
    const odo = j.odo.sort((a, b) => a - b), eco = (mpg.get(`${c.id}|${j.year}`) ?? []).sort((a, b) => a - b);
    const half = [round5(at(odo, 0.25) ?? 0), round5(at(odo, 0.75) ?? 0)];
    return {
      y: j.year, i: j.index, n: j.n,
      p: j.n < 15 ? [] : [...j.parts].map(([p, n]) => [p, Math.round((100 * n) / j.n)]).filter(([, n]) => n >= 5).sort((a, b) => b[1] - a[1]).slice(0, 5),
      m: odo.length >= 25 && half[1] > half[0] ? half : null,
      w: j.n >= 40 ? phrases(j) : [],
      g: eco.length ? [at(eco, 0.1), at(eco, 0.9)] : null,
      f: j.files.sort((a, b) => a[1].length - b[1].length),
    };
  }),
})).filter((c) => c.years.filter((y) => y.i != null).length >= 2 || c.years.filter((y) => y.n >= 40).length >= 3);
writeFileSync(new URL("src/data/used.json", root), `{"seen":"${new Date().toISOString().slice(0, 10)}","complaints":${total},"cars":[\n${out.map((c) => JSON.stringify(c)).join(",\n")}\n]}\n`);
console.log(`${out.length} cars, ${out.reduce((a, c) => a + c.years.length, 0)} years, ${blanked.length} rates left out`);
console.log("left out:", cars.filter((c) => !out.some((o) => o.id === c.id)).map((c) => c.name).join(", "));
if (process.env.SHOW) console.log(blanked.join("\n"));
