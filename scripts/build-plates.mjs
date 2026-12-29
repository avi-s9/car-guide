// After `vite build`: one small page per plate, so a shared link shows that plate's picture in group chats.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { PLATES } from "../src/lib/plates.ts";

const dist = new URL("../dist/", import.meta.url);
const html = readFileSync(new URL("index.html", dist), "utf8");
const site = "https://whatcarshouldiget.com";
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const set = (h, re, v) => { if (!re.test(h)) throw new Error(`index.html changed: ${re}`); return h.replace(re, (_, a, b) => a + esc(v) + b); };

for (const p of PLATES) {
  let h = html;
  h = set(h, /(<title>)[^<]*(<\/title>)/, `${cap(p.name)} | Which car are you?`);
  h = set(h, /(property="og:title" content=")[^"]*(")/, `I got ${p.tag}. Which car are you?`);
  h = set(h, /(property="og:description" content=")[^"]*(")/, `${cap(p.name)}. ${p.say}`);
  h = set(h, /(name="description" content=")[^"]*(")/, `${cap(p.name)}. ${p.say}`);
  h = set(h, /(property="og:image" content=")[^"]*(")/, `${site}/og/${p.slug}.png`);
  h = set(h, /(rel="canonical" href=")[^"]*(")/, `${site}/`);
  const dir = new URL(`plate/${p.slug}/`, dist);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL("index.html", dir), h);
}
console.log(`${PLATES.length} plate pages`);
