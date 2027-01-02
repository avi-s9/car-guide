// Turns data/*.psv into src/data/cars.json. Run: npm run data
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";

const root = new URL("..", import.meta.url);
const rows = (file) =>
  existsSync(new URL(file, root))
    ? readFileSync(new URL(file, root), "utf8").split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.split("|"))
    : [];

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const CLASSES = ["small", "sedan", "sport", "csuv", "msuv", "suv3", "van", "truck"];
const POWER = "ghpef";
const SOURCES = ["c", "b", "m", "k", "v", "e"];

const economy = new Map(rows("data/economy.psv").map((r) => [r[0], r]));
const complaints = new Map(rows("data/complaints.psv").map((r) => [r[0], r]));
const styles = new Map(rows("data/style.psv").map((r) => [r[0], r[1]?.trim()]));
const safety = new Map(rows("data/safety.psv").map((r) => [r[0], r]));
// Best sellers, Jan to Sep 2026, by the name each maker reports. Used to decide what counts as "overlooked".
const popular = new Set(rows("data/best-sellers.psv").map((r) => r[0]));

const bad = [];
const cars = rows("data/cars.psv").map((r) => {
  const [make, model, year, cls, power, price, delivery, src, seats, drive, scores, line] = r;
  const id = slug(`${make} ${model}`);
  const powers = power.split(",");
  if (r.length !== 12) bad.push(`${id}: ${r.length} columns`);
  if (!CLASSES.includes(cls)) bad.push(`${id}: class ${cls}`);
  if (!powers.every((p) => POWER.includes(p) && p.length === 1)) bad.push(`${id}: power ${power}`);
  if (!(+price > 15000 && +price < 400000)) bad.push(`${id}: price ${price}`);
  if (!SOURCES.includes(src)) bad.push(`${id}: source ${src}`);
  if (!(+seats >= 2 && +seats <= 9)) bad.push(`${id}: seats ${seats}`);
  if (!["a", "o", "n"].includes(drive)) bad.push(`${id}: drive ${drive}`);
  if (!/^[0-5]{4}$/.test(scores)) bad.push(`${id}: scores ${scores}`);
  const [sport, lux, rugged, quirk] = [...scores].map(Number);
  const style = styles.get(id) ?? "";
  if (!/^[0-4]{3}$/.test(style)) bad.push(`${id}: no looks in data/style.psv`);
  const [boxy, loud, retro] = [...style].map(Number);
  const eco = economy.get(id);
  const safe = safety.get(id);
  const gripes = complaints.get(id);
  return {
    id, make, model, year: year ? +year : null, cls, powers, price: +price,
    delivery: delivery === "inc" ? "inc" : delivery ? +delivery : null,
    src, seats: +seats, drive, sport, lux, rugged, quirk, boxy, loud, retro, line,
    mpg: eco?.[1] ? +eco[1] : null, range: eco?.[2] ? +eco[2] : null, ecoYear: eco?.[3] ? +eco[3] : null,
    pricedMpg: eco?.[4] ? +eco[4] : null, pricedKwh: eco?.[5] ? +eco[5] : null, fuel: eco?.[6]?.trim() || null,
    ecoSrc: eco?.[7] || null, ecoNote: eco?.[8] || null,
    stars: safe?.[1] ? +safe[1] : null, starsYear: safe?.[2] ? +safe[2] : null,
    gripes: gripes ? { index: +gripes[1], from: +gripes[2], to: +gripes[3], count: +gripes[4], about: gripes[5] || null, covers: gripes[6]?.trim() || null } : null,
    popular: popular.has(id),
  };
});
for (const [id, r] of economy) {
  if (r[4] && !(+r[4] >= 8 && +r[4] <= 70)) bad.push(`economy ${id}: priced mpg ${r[4]}`);
  if (r[5] && !(+r[5] >= 15 && +r[5] <= 90)) bad.push(`economy ${id}: kWh per 100 miles ${r[5]}`);
  if (r[6]?.trim() && !["r", "p", "d"].includes(r[6].trim())) bad.push(`economy ${id}: fuel ${r[6]}`);
  if (!/^[ucm]+$/.test(r[7] ?? "")) bad.push(`economy ${id}: source ${r[7]}`);
  if (r[8] && !["awd", "near"].includes(r[8])) bad.push(`economy ${id}: note ${r[8]}`);
}
for (const [id, r] of complaints) {
  if (r.length !== 7) bad.push(`complaints ${id}: ${r.length} columns`);
  if (!(+r[1] >= 1 && +r[1] <= 3000)) bad.push(`complaints ${id}: index ${r[1]}`);
  if (!(+r[2] >= 2010 && +r[2] <= +r[3] && +r[3] <= 2027)) bad.push(`complaints ${id}: years ${r[2]} to ${r[3]}`);
}
const ids = new Set(cars.map((c) => c.id));
if (ids.size !== cars.length) bad.push("duplicate ids");
for (const [name, set] of [["economy", economy.keys()], ["safety", safety.keys()], ["style", styles.keys()], ["complaints", complaints.keys()], ["best-sellers", popular]])
  for (const id of set) if (!ids.has(id)) bad.push(`${name}: no such car ${id}`);
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }

mkdirSync(new URL("src/data/", root), { recursive: true });
writeFileSync(new URL("src/data/cars.json", root), "[\n" + cars.map((c) => JSON.stringify(c)).join(",\n") + "\n]\n");
console.log(`${cars.length} cars, ${cars.filter((c) => c.mpg || c.range).length} with economy, ${cars.filter((c) => c.stars).length} with safety stars, ${cars.filter((c) => c.gripes).length} with owner complaints, ${popular.size} best sellers`);
