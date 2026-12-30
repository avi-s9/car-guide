// Redraws public/og/*.png, the pictures group chats show for the home page and each plate.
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
for (const [slug, data] of all) writeFileSync(new URL(`${slug}.png`, out), Buffer.from(data, "base64"));
await b.close();
console.log(`${all.length + 1} pictures`);
