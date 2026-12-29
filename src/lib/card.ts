import type { Plate } from "./plates";

/** Draws the picture people share. With no picks it is the wide link preview. */
export async function drawCard(plate: Plate, picks: { label: string; name: string }[] = []): Promise<HTMLCanvasElement> {
  await Promise.all([document.fonts.load("800 80px 'Overpass Variable'"), document.fonts.load("700 80px 'Overpass Mono'")]);
  const wide = !picks.length;
  const W = 1200, H = wide ? 630 : 1200;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const x = cv.getContext("2d")!;
  const box = (l: number, t: number, w: number, h: number, r: number, fill: string) => { x.fillStyle = fill; x.beginPath(); x.roundRect(l, t, w, h, r); x.fill(); };
  const fit = (s: string, size: number, max: number, weight = 800, face = "'Overpass Variable'") => {
    do { x.font = `${weight} ${size}px ${face}, sans-serif`; size -= 2; } while (x.measureText(s).width > max && size > 20);
  };
  const sky = x.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0, "#6FB7E3"); sky.addColorStop(1, "#FBE2BE");
  x.fillStyle = sky; x.fillRect(0, 0, W, H);
  // Back of the car, from the lights down.
  box(-60, 70, W + 120, wide ? 700 : 620, 90, "#C8321F");
  box(-60, 70, W + 120, 60, 60, "#DB4A35");
  box(20, 190, 150, 170, 34, "#7E150B"); box(W - 170, 190, 150, 170, 34, "#7E150B");
  box(40, 210, 110, 56, 18, "#FFB38A"); box(W - 150, 210, 110, 56, 18, "#FFB38A");
  // The plate.
  box(226, 118, 748, 372, 36, "#8E1F12"); box(230, 110, 740, 372, 36, "#F7F4E9");
  x.strokeStyle = "#174A8C"; x.lineWidth = 8; x.beginPath(); x.roundRect(246, 126, 708, 340, 26); x.stroke();
  x.textAlign = "center"; x.fillStyle = "#174A8C";
  fit("Blind Spot", 50, 500); x.fillText("Blind Spot", 600, 188);
  fit(plate.tag, 170, 640, 700, "'Overpass Mono'"); x.fillText(plate.tag, 600, 356);
  x.fillStyle = "#B8291A"; fit("Which car are you?", 38, 500, 700); x.fillText("Which car are you?", 600, 440);
  for (const sx of [330, 870]) { x.fillStyle = "#9A9A92"; x.beginPath(); x.arc(sx, 162, 11, 0, 7); x.fill(); }
  x.fillStyle = "#fff"; fit(`I am ${plate.name}`, 64, 1080); x.fillText(`I am ${plate.name}`, 600, wide ? 572 : 590);
  if (!wide) {
    x.fillStyle = "#2B2E33"; x.fillRect(0, 650, W, H - 650);
    x.fillStyle = "#F3C13A"; for (let i = 0; i < 9; i++) x.fillRect(20 + i * 136, 672, 80, 9);
    x.textAlign = "left";
    picks.forEach((p, i) => {
      const y = 780 + i * 132;
      x.fillStyle = "#F3C13A"; fit(p.label, 36, 1040, 700); x.fillText(p.label, 80, y);
      x.fillStyle = "#fff"; fit(p.name, 66, 1040); x.fillText(p.name, 80, y + 66);
    });
  }
  return cv;
}
