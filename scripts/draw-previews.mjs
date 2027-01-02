// Redraws public/og/*.png, the pictures group chats show for the home page, each plate and each movie poster.
// Run `npm run dev -- --host 127.0.0.1`, then `node scripts/draw-previews.mjs`. Needs Playwright.
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const out = new URL("../public/og/", import.meta.url);
mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const p = await b.newPage();
await p.goto("http://127.0.0.1:8080/");
const all = await p.evaluate(async () => {
  const { drawCard } = await import("/src/lib/card.ts");
  const { PLATES } = await import("/src/lib/plates.ts");
  const o = [];
  for (const x of PLATES) o.push([x.slug, (await drawCard(x)).toDataURL("image/png").split(",")[1]]);
  return o;
});
// The home page picture is the overhead sign itself.
const home = await b.newPage({ viewport: { width: 1200, height: 630 } });
await home.goto("http://127.0.0.1:8080/");
await home.addStyleTag({ content: `.top, .funsign, .fine, .big button { display: none !important } .hero { padding-top: 40px !important; height: 630px; display: flex; flex-direction: column; justify-content: space-between }
  .big { width: 1060px !important } .big h1 { font-size: 84px !important } .big p { font-size: 32px !important; max-width: none !important; margin-bottom: 0 !important } .road { margin: 0 !important; height: 210px !important }` });
await home.evaluate(() => document.fonts.ready);
await home.screenshot({ path: new URL("home.png", out).pathname });
// Each poster, starring the cars it suits best.
const films = await b.newPage();
await films.goto("http://127.0.0.1:8080/");
const reels = await films.evaluate(async () => {
  const { DECK } = await import("/src/lib/deck.ts");
  const T = await import("/src/lib/taste.ts");
  const fits = (f) => {
    const mid = (d) => DECK.reduce((s, c) => s + c.is[d], 0) / DECK.length, wide = (d) => Math.sqrt(DECK.reduce((s, c) => s + (c.is[d] - mid(d)) ** 2, 0) / DECK.length);
    const order = DECK.map((c, i) => [Object.entries(f.like).reduce((s, [d, v]) => s + (v * (c.is[d] - mid(d))) / wide(d), 0), i]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
    for (let yes = 2; yes < 10; yes++) for (let no = 2; no < 14; no++) {
      const code = T.packTaste(DECK.map((_, i) => (order.indexOf(i) < yes ? 3 : order.indexOf(i) >= DECK.length - no ? 1 : 2)));
      if (T.tasteFrom(code).feature.slug === f.slug) return code;
    }
    throw new Error(`no taste leads to ${f.slug}`);
  };
  return T.ALL_FEATURES.map((f) => [f.slug, f === T.EASY ? T.packTaste(DECK.map((_, i) => (i ? 3 : 2))) : f === T.TOUGH ? T.packTaste(DECK.map((c) => (c.id === "ls400" ? 2 : 1))) : fits(f)]);
});
for (const [slug, code] of [...reels, ["double-feature", reels[1][1]]]) {
  await films.goto(`http://127.0.0.1:8080/#taste-${code}`);
  await films.waitForFunction((s) => location.hash.includes(s) && document.querySelector(".poster svg"), code);
  all.push([`feature-${slug}`, await films.evaluate(async ([code, slug]) => {
    const { drawPoster } = await import("/src/lib/postercard.ts");
    const taste = (await import("/src/lib/taste.ts")).tasteFrom(code);
    const who = { name: "", taste: slug === "double-feature" ? { ...taste, feature: { ...taste.feature, title: "Double Feature" } } : taste };
    return (await drawPoster(who, document.querySelector(".poster svg"), [], true)).toDataURL("image/png").split(",")[1];
  }, [code, slug])]);
}
for (const [slug, data] of all) writeFileSync(new URL(`${slug}.png`, out), Buffer.from(data, "base64"));
await b.close();
console.log(`${all.length + 1} pictures`);
