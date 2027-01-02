// After `vite build`: one small page per plate and movie poster, so a shared link shows that plate's picture in group chats.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { PLATES } from "../src/lib/plates.ts";
import { ALL_FEATURES } from "../src/lib/taste.ts";

const dist = new URL("../dist/", import.meta.url);
const html = readFileSync(new URL("index.html", dist), "utf8");
const site = html.match(/rel="canonical" href="(.*?)\/"/)[1];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const set = (h, re, v) => { if (!re.test(h)) throw new Error(`index.html changed: ${re}`); return h.replace(re, (_, a, b) => a + esc(v) + b); };

function page(path, title, heading, about, picture) {
  let h = html;
  h = set(h, /(<title>)[^<]*(<\/title>)/, title);
  h = set(h, /(property="og:title" content=")[^"]*(")/, heading);
  h = set(h, /(property="og:description" content=")[^"]*(")/, about);
  h = set(h, /(name="description" content=")[^"]*(")/, about);
  h = set(h, /(property="og:image" content=")[^"]*(")/, `${site}/og/${picture}.png`);
  const dir = new URL(path, dist);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL("index.html", dir), h);
}
for (const p of PLATES) page(`plate/${p.slug}/`, `${cap(p.name)} | Which car are you?`, `I got ${p.tag}. Which car are you?`, `${cap(p.name)}. ${p.say}`, p.slug);
for (const f of ALL_FEATURES) page(`feature/${f.slug}/`, `${f.title} | What is your taste in cars?`, `My taste in cars: ${f.title}. What is yours?`, `${f.tag} React to 24 cars from eight decades, then see where our tastes meet.`, `feature-${f.slug}`);
page("feature/double-feature/", "Double feature | Where our tastes in cars meet", "Our tastes in cars, side by side", "Where we agree, what we would fight over, and the new cars we would both like.", "feature-double-feature");
console.log(`${PLATES.length} plate pages, ${ALL_FEATURES.length + 1} poster pages`);
