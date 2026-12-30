import type { Moment } from "./life.ts";

/** Draws the ground under the drive, seen from above like the lot. What is beside the road follows the life being lived. */
export const PX_PER_MONTH = 120;
const PAINT = "#f7f4e9", ASPHALT = "#2b2e33";

interface Shot { width: number; height: number; top: number; lanes: number; lane: number; t: number; end: number; moments: Moment[]; clock: number }
interface Ground { place: "town" | "city" | "country"; cold: boolean }

/** Steady random number for a spot on the map, so the same tree is always in the same place. */
const rnd = (a: number, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

const COLORS = {
  town: { ground: "#8fb573", tree: "#4f8450", dark: "#3f6e43" },
  country: { ground: "#c9b36b", tree: "#6f8b46", dark: "#58713a" },
  city: { ground: "#b9bbb8", tree: "#5f8f62", dark: "#4b7551" },
};
const ROOFS = ["#b5563f", "#8d6a55", "#5f7486", "#a08a62"];
const BLOCKS = ["#8b9198", "#a39a8c", "#747d88", "#9aa39b"];

export function drawScene(g: CanvasRenderingContext2D, s: Shot) {
  const { width: w, height: h, top, t, moments } = s;
  const road = s.lanes * s.lane, foot = top + road;
  const left = t * PX_PER_MONTH;
  const at = (x: number): Ground => {
    // The change shows from the sign onward, and the sign is where the cars are.
    const month = (x - w * 0.5) / PX_PER_MONTH;
    let last: Moment | null = null;
    for (const m of moments) if (m.month === 0 || m.month <= month) last = m;
    return last ? { place: last.after.place, cold: last.after.cold } : { place: "town", cold: false };
  };
  const cell = 60, first = Math.floor(left / cell) - 2, count = Math.ceil(w / cell) + 4;
  for (let i = first; i < first + count; i++) {
    const { place, cold } = at(i * cell), c = COLORS[place];
    g.fillStyle = cold ? "#e6edf0" : c.ground;
    const x = i * cell - left;
    g.fillRect(x, 0, cell + 1, top);
    g.fillRect(x, foot, cell + 1, h - foot);
    if (place === "country" && !cold) { g.fillStyle = "#bda55c"; for (let k = 0; k < 4; k++) g.fillRect(x + k * 15, 0, 5, top - 14); }
  }
  for (let i = first; i < first + count; i++) {
    const { place, cold } = at(i * cell), x = i * cell - left;
    for (const side of [0, 1]) {
      const r = rnd(i, side), y0 = side ? foot + 14 : 0, tall = side ? h - foot - 14 : top - 16;
      if (place === "city") {
        g.fillStyle = "rgb(0 0 0 / .22)"; g.fillRect(x + 7, y0 + 4, cell - 10, tall);
        g.fillStyle = cold ? "#f4f8f9" : BLOCKS[Math.floor(r * 4)]; g.fillRect(x + 3, y0 - (side ? 0 : 4), cell - 10, tall);
        g.fillStyle = "rgb(0 0 0 / .16)"; g.fillRect(x + 12 + r * 14, y0 + tall * 0.3, 14, Math.min(12, tall * 0.4));
      } else if (r < (place === "town" ? 0.3 : 0.08)) {
        const high = Math.min(38, tall - 2), y = y0 + (tall - high) * 0.5;
        g.fillStyle = "rgb(0 0 0 / .2)"; g.fillRect(x + 8, y + 5, 46, high);
        g.fillStyle = cold ? "#f7fbfc" : ROOFS[Math.floor(rnd(i, 9) * 4)]; g.fillRect(x + 4, y, 46, high);
        g.fillStyle = "rgb(0 0 0 / .18)"; g.fillRect(x + 4, y + high / 2, 46, high / 2);
      } else {
        const n = place === "town" ? 2 : 1;
        for (let k = 0; k < n; k++) {
          if (rnd(i, side * 7 + k + 3) < 0.25) continue;
          const size = 7 + rnd(i, k + 20) * 9, cx = x + 10 + rnd(i, k + side * 5 + 30) * 40, cy = y0 + 8 + rnd(i, k + side * 5 + 40) * Math.max(4, tall - 18);
          g.fillStyle = "rgb(0 0 0 / .18)"; g.beginPath(); g.arc(cx + 4, cy + 4, size, 0, 7); g.fill();
          g.fillStyle = cold ? "#cfdcd9" : COLORS[place].dark; g.beginPath(); g.arc(cx, cy, size, 0, 7); g.fill();
          g.fillStyle = cold ? "#fff" : COLORS[place].tree; g.beginPath(); g.arc(cx - size * 0.2, cy - size * 0.2, size * 0.68, 0, 7); g.fill();
        }
      }
    }
  }
  // Road
  g.fillStyle = "#a9adae"; g.fillRect(0, top - 10, w, road + 20);
  g.fillStyle = ASPHALT; g.fillRect(0, top, w, road);
  g.strokeStyle = PAINT; g.lineWidth = 3;
  g.globalAlpha = 0.45;
  g.setLineDash([32, 40]); g.lineDashOffset = left;
  for (let i = 1; i < s.lanes; i++) { g.beginPath(); g.moveTo(0, top + i * s.lane); g.lineTo(w, top + i * s.lane); g.stroke(); }
  g.setLineDash([]); g.globalAlpha = 1;
  // Year lines, painted across every lane
  g.textBaseline = "middle"; g.font = '800 20px "Overpass Variable", Overpass, sans-serif';
  for (let y = 1; y * 12 <= s.end; y++) {
    // Everybody has to cross the finish, so that line ends up behind the last car.
    const x = y * 12 * PX_PER_MONTH - left + (y * 12 === s.end ? -40 : w * 0.5);
    if (x < -60 || x > w + 60) continue;
    if (y * 12 === s.end) {
      for (let a = 0; a < road / 11; a++) for (let b = 0; b < 3; b++) { g.fillStyle = (a + b) % 2 ? "#1b1b18" : PAINT; g.fillRect(x + b * 11, top + a * 11, 11, Math.min(11, road - a * 11)); }
    } else {
      g.fillStyle = "rgb(243 193 58 / .75)"; g.fillRect(x, top, 5, road);
      g.save(); g.translate(x + 20, top + road / 2); g.rotate(Math.PI / 2); g.textAlign = "center"; g.fillText(`YEAR ${y + 1}`, 0, 0); g.restore();
    }
  }
  // Snow
  if (at(left + w * 0.5).cold) {
    g.fillStyle = "#fff";
    for (let i = 0; i < 90; i++) {
      const fall = s.clock * (0.03 + rnd(i, 2) * 0.05);
      const x = (((rnd(i) * w * 1.4 - fall * 0.5 - left * 0.4) % (w + 20)) + w + 20) % (w + 20) - 10, y = (rnd(i, 5) * h + fall) % h;
      g.globalAlpha = (y > top && y < foot ? 0.3 : 0.6) + rnd(i, 8) * 0.35; g.beginPath(); g.arc(x, y, 1.2 + rnd(i, 4) * 2.2, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
}
