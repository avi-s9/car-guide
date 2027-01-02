import type { Who } from "./taste";

/** Draws a poster as a picture to share. `art` is the poster's own scene, taken from the page. With `wide` it is a link preview. */
export async function drawPoster(who: Who, art: SVGElement, next: string[] = [], wide = false): Promise<HTMLCanvasElement> {
  await Promise.all([document.fonts.load("800 80px 'Overpass Variable'"), document.fonts.load("900 80px 'Overpass Variable'")]);
  const { feature: f, star } = who.taste;
  const W = 1200, H = wide ? 630 : 1440;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const x = cv.getContext("2d")!;
  const copy = art.cloneNode(true) as SVGElement;
  copy.setAttribute("width", "1600"); copy.setAttribute("height", "1000");
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(copy));
  await img.decode();
  const fit = (s: string, size: number, max: number, weight = 800) => { do { x.font = `${weight} ${size}px 'Overpass Variable', sans-serif`; size -= 2; } while (x.measureText(s).width > max && size > 20); };
  const say = (s: string, px: number, y: number, size: number, color: string, max: number, weight = 800) => { x.fillStyle = color; fit(s, size, max, weight); x.fillText(s, px, y); };
  /** The title over as few lines as keep it big. */
  const lines = (s: string, max: number, size: number) => {
    x.font = `900 ${size}px 'Overpass Variable', sans-serif`;
    const out: string[] = [""];
    for (const w of s.split(" ")) { const t = `${out[out.length - 1]} ${w}`.trim(); if (x.measureText(t).width > max && out[out.length - 1]) out.push(w); else out[out.length - 1] = t; }
    return out;
  };
  x.fillStyle = f.ink; x.fillRect(0, 0, W, H);
  x.textAlign = "center";
  const top = who.name ? `${who.name}'s taste in cars` : "My taste in cars";
  if (wide) {
    // Title across the top, whole car below.
    x.drawImage(img, 0, 400, 1600, 600, 0, 180, 1200, 450);
    x.textAlign = "left";
    say("What is your taste in cars?", 44, 54, 32, "#f3c13a", 700);
    say(f.title, 44, 146, 100, "#f7f4e9", 1110, 900);
    x.textAlign = "right";
    say("Blind Spot", 1156, 54, 32, "#f7f4e9", 300);
    return cv;
  }
  say(top, 600, 84, 42, "#f3c13a", 1080);
  const t = lines(f.title, 1100, 150);
  const big = t.length > 1 ? 136 : 150;
  t.forEach((l, i) => say(l, 600, 226 + i * 130, big, "#f7f4e9", 1110, 900));
  const y = 270 + (t.length - 1) * 130, h = H - y - 430;
  const sw = 1600, sh = Math.min(1000, (h / W) * sw);
  x.drawImage(img, 0, 1000 - sh, sw, sh, 0, y, W, h);
  let b = y + h + 78;
  say(`Starring the ${star.year} ${star.name}`, 600, b, 58, "#f7f4e9", 1100);
  say(f.tag, 600, (b += 62), 40, "#f7f4e9", 1100, 600);
  if (next.length) { say("New cars with the same taste", 600, (b += 92), 36, "#f3c13a", 1100); say(next.join("  ·  "), 600, (b += 58), 46, "#f7f4e9", 1110); }
  say("Blind Spot  |  What is your taste in cars?", 600, H - 44, 32, "#f7f4e9", 1100, 600);
  return cv;
}
