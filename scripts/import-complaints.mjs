// Turns The Lemon Index's by-year file (CC BY 4.0) into data/complaints.psv.
// Download lemon-index-by-year.csv and lemon-index-by-model.csv from https://lemonindex.com/data/, then:
// node scripts/import-complaints.mjs <by-year file> <by-model file> && npm run data
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("..", import.meta.url);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/** Quoted fields may hold commas. */
const split = (l) => [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map((m) => m[1].replace(/^"|"$/g, "").replace(/""/g, '"')).slice(0, -1);

/** Our name for a car whose name differs in the file. Only true matches: a different car with a similar name is left out. */
const SAME = JSON.parse(readFileSync(new URL("scripts/complaint-names.json", root), "utf8"));
/** The last five model years on sale long enough to have complaints. */
const FROM = 2021, TO = 2025;
/** Enough cars sold that an average car would have drawn this many complaints. Below it, luck decides. */
const ENOUGH = 40;

const table = (file) => readFileSync(file, "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("#")).map(split);
const [head, ...lines] = table(process.argv[2]);
const at = (n) => { const i = head.indexOf(n); if (i < 0) throw new Error(`no column ${n}`); return i; };
const col = Object.fromEntries(["model", "model_year", "lemon_index", "nhtsa_complaints"].map((n) => [n, at(n)]));
const tops = [1, 2, 3].map((n) => [at(`top_problem_${n}`), at(`top_problem_${n}_pct`)]);

/** The file splits some parts by NHTSA's old and new wording. Said here in plain words. */
const PLAIN = {
  "service brakes, hydraulic": "brakes", "parking brake": "brakes", "fuel system, gasoline": "the fuel system", "fuel system, diesel": "the fuel system", "fuel system, other": "the fuel system", "fuel system": "the fuel system",
  "wipers & visibility": "windshield and wipers", visibility: "windshield and wipers", electrical: "electrical problems", engine: "the engine", "transmission & drivetrain": "the transmission",
  "speed control": "speed control", "body structure": "the body", "doors, locks & latches": "doors and locks", "backup camera": "the backup camera", "equipment": null,
};
const plain = (s) => (s in PLAIN ? PLAIN[s] : s);

const byName = new Map();
for (const r of lines) {
  const y = +r[col.model_year], index = +r[col.lemon_index], n = +r[col.nhtsa_complaints];
  if (y < FROM || y > TO || !(index > 0) || !(n > 0)) continue;
  const id = slug(r[col.model]);
  const g = byName.get(id) ?? byName.set(id, { n: 0, expected: 0, years: [], about: new Map() }).get(id);
  g.n += n;
  // What an average car would have drawn from the same sales. Summing this pools the years fairly.
  g.expected += (n * 100) / index;
  g.years.push(y);
  // One complaint can name both wordings of a part, so take the larger and do not add them.
  const parts = new Map();
  for (const [name, pct] of tops) { const p = r[name] && plain(r[name]); if (p) parts.set(p, Math.max(parts.get(p) ?? 0, +r[pct])); }
  for (const [p, pct] of parts) g.about.set(p, (g.about.get(p) ?? 0) + (n * pct) / 100);
}

// Ford's trucks have no score by year, only one for every model year together.
const [modelHead, ...models] = table(process.argv[3]);
const whole = (family) => {
  const r = models.find((m) => slug(m[modelHead.indexOf("model")]) === family);
  if (!r) return null;
  const [from, to] = r[modelHead.indexOf("score_model_years")].split("-").map(Number);
  return { index: +r[modelHead.indexOf("lemon_index")], from, to, n: +r[modelHead.indexOf("nhtsa_complaints_3yr")] };
};

const ours = readFileSync(new URL("data/cars.psv", root), "utf8").split("\n").filter((l) => l && !l.startsWith("#")).map((l) => slug(l.split("|").slice(0, 2).join(" ")));
const out = [], few = [], none = [];
for (const id of ours) {
  const [name, covers] = SAME[id] === null ? [] : SAME[id] ?? [id];
  const g = byName.get(name);
  if (name === "ford-f-series") {
    const w = whole(name);
    out.push([id, w.index, w.from, w.to, w.n, "", covers].join("|"));
    continue;
  }
  if (!g) { none.push(id); continue; }
  if (g.expected < ENOUGH) { few.push(id); continue; }
  const [about, hits] = [...g.about].sort((a, b) => b[1] - a[1])[0] ?? [];
  out.push([id, Math.round((100 * g.n) / g.expected), Math.min(...g.years), Math.max(...g.years), g.n, hits >= 10 && hits / g.n >= 0.15 ? about : "", covers ?? ""].join("|"));
}
writeFileSync(new URL("data/complaints.psv", root), `# id|owner complaints per car sold, 100 is the average car of the same age|first model year|last model year|complaints counted|named most often|what the figure covers, if wider than this car
# From The Lemon Index, lemonindex.com, CC BY 4.0, pooled by scripts/import-complaints.mjs. Based on complaints owners filed with NHTSA.
${out.join("\n")}\n`);
console.log(`${out.length} cars. Too few sold: ${few.join(", ")}\nNot in the file: ${none.join(", ")}`);
