import { memo, useId } from "react";
import type { DeckCar, Ink, Rim } from "../lib/deck";

const INK: Record<Exclude<Ink, "body" | "two">, string> = { glass: "#1b2733", chrome: "#dfe5e8", black: "#16181b", lamp: "#fff3c4", tail: "#d5281b", line: "rgb(0 0 0 / .38)" };
const SPOKES: Record<Rim, { face: string; cut: string; n: number }> = {
  hub: { face: "#dfe5e8", cut: "#8d979d", n: 0 }, white: { face: "#dfe5e8", cut: "#8d979d", n: 0 }, steel: { face: "#aab2b6", cut: "#3b4147", n: 8 },
  wire: { face: "#c9d0d4", cut: "#4a5157", n: 16 }, alloy: { face: "#c3cacd", cut: "#2a2e33", n: 5 }, gold: { face: "#d5a83e", cut: "#3d2f0e", n: 5 }, dark: { face: "#3a3f45", cut: "#101214", n: 5 },
};

function Wheel({ x, r, rim }: { x: number; r: number; rim: Rim }) {
  const y = 150 - r, s = SPOKES[rim], R = r * 0.64;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#141517" />
      {rim === "white" && <circle cx={x} cy={y} r={r * 0.8} fill="#f4f0e4" />}
      <circle cx={x} cy={y} r={R} fill={s.face} />
      {Array.from({ length: s.n }, (_, i) => {
        const a = (i / s.n) * 2 * Math.PI, wide = s.n === 5;
        return <circle key={i} cx={x + Math.cos(a) * R * (wide ? 0.62 : 0.7)} cy={y + Math.sin(a) * R * (wide ? 0.62 : 0.7)} r={R * (wide ? 0.27 : s.n === 8 ? 0.15 : 0.1)} fill={s.cut} />;
      })}
      <circle cx={x} cy={y} r={R * (s.n ? 0.2 : 0.5)} fill={s.n ? s.cut : "#f7fafb"} stroke={s.cut} strokeWidth={s.n ? 0 : 1} />
    </g>
  );
}

/** One deck car from the side, on transparent ground. `x` centres it when it sits inside a bigger picture. */
export const SideArt = memo(function SideArt({ car, dim }: { car: DeckCar; dim?: boolean }) {
  const id = useId().replace(/:/g, "");
  const ink = (k: Ink) => (k === "body" ? car.paint : k === "two" ? car.two ?? car.paint : INK[k]);
  const [back, front, r] = car.wheels;
  const shell = car.art.filter(([k, , w]) => (k === "body" || k === "two") && !w).map(([, d]) => d);
  return (
    <g opacity={dim ? 0.3 : 1}>
      <defs>
        <linearGradient id={id + "s"} gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="132">
          <stop offset="0" stopColor="#fff" stopOpacity=".26" /><stop offset=".58" stopColor="#fff" stopOpacity=".1" /><stop offset=".72" stopColor="#000" stopOpacity=".03" /><stop offset="1" stopColor="#000" stopOpacity=".42" />
        </linearGradient>
        <clipPath id={id + "b"}>{shell.map((d) => <path key={d} d={d} />)}</clipPath>
      </defs>
      <ellipse cx={car.len / 2} cy="150" rx={car.len / 2 + 6} ry="5" fill="#000" opacity=".4" />
      <path d={`M${back} 116H${front}V136H${back}Z`} fill="#0d0e10" />
      {car.skirt && <Wheel x={back} r={r} rim={car.rim} />}
      {car.art.map(([k, d, w], i) => w
        ? <path key={i} d={d} fill="none" stroke={ink(k)} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
        : <g key={i}><path d={d} fill={ink(k)} />{(k === "body" || k === "two") && <path d={d} fill={`url(#${id}s)`} />}</g>)}
      <g clipPath={`url(#${id}b)`} fill="#0d0e10">{!car.skirt && <circle cx={back} cy={150 - r} r={r + 4} />}<circle cx={front} cy={150 - r} r={r + 4} /></g>
      {!car.skirt && <Wheel x={back} r={r} rim={car.rim} />}<Wheel x={front} r={r} rim={car.rim} />
    </g>
  );
});

export function SideCar({ car, dim }: { car: DeckCar; dim?: boolean }) {
  return <svg className="sidecar" viewBox={`${(car.len - 392) / 2} 4 392 154`} aria-hidden="true"><SideArt car={car} dim={dim} /></svg>;
}
