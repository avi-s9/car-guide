import { memo } from "react";
import { decadeOf, type DeckCar } from "../lib/deck";
import { SideArt } from "./SideCar";

const ray = (i: number, n: number, x: number, y: number, r: number) => {
  const a = (i / n) * 2 * Math.PI, b = ((i + 0.5) / n) * 2 * Math.PI;
  return `M${x} ${y}L${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}L${(x + Math.cos(b) * r).toFixed(1)} ${(y + Math.sin(b) * r).toFixed(1)}Z`;
};
const star = (x: number, y: number, r: number) => `M${x} ${y - r}Q${x + r * 0.12} ${y - r * 0.12} ${x + r} ${y}Q${x + r * 0.12} ${y + r * 0.12} ${x} ${y + r}Q${x - r * 0.12} ${y + r * 0.12} ${x - r} ${y}Q${x - r * 0.12} ${y - r * 0.12} ${x} ${y - r}Z`;

/** What each decade looked like on a poster. 400 by 250, ground from y=205. */
const SCENE: Record<number, JSX.Element> = {
  1950: <><rect width="400" height="250" fill="#f6c9b4" />{Array.from({ length: 18 }, (_, i) => <path key={i} d={ray(i, 18, 200, 150, 330)} fill="#f9dcc4" />)}
    <path d={star(64, 58, 30) + star(338, 42, 22) + star(300, 92, 11) + star(108, 104, 9)} fill="#2a8c8a" /><path d={star(64, 58, 13) + star(338, 42, 9)} fill="#f7f4e9" /><rect y="205" width="400" height="45" fill="#2a8c8a" /><path d="M0 205H400" stroke="#f7f4e9" strokeWidth="4" /></>,
  1960: <><rect width="400" height="250" fill="#f3a63b" /><circle cx="200" cy="150" r="128" fill="#ef7f3a" /><circle cx="200" cy="150" r="96" fill="#e85d3c" /><circle cx="200" cy="150" r="64" fill="#f7d774" />
    <path d="M0 176Q50 150 100 176T200 176T300 176T400 176V250H0Z" fill="#22707c" /><path d="M0 192Q50 168 100 192T200 192T300 192T400 192V250H0Z" fill="#175561" /><rect y="208" width="400" height="42" fill="#f1dfb5" /></>,
  1970: <><rect width="400" height="250" fill="#f2dfb3" />{["#6b2f1a", "#b4481e", "#e07b25", "#f0b23e"].map((c, i) => <path key={c} d={`M-20 ${190 + i * 1}V${150 - i * 20}Q-20 ${60 + i * 20} 90 ${60 + i * 20}H210Q${300 - i * 20} ${60 + i * 20} ${300 - i * 20} 150V205`} fill="none" stroke={c} strokeWidth="20" />)}
    <circle cx="346" cy="66" r="30" fill="#b4481e" /><rect y="205" width="400" height="45" fill="#6b2f1a" /></>,
  1980: <><defs><linearGradient id="e80" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b0f45" /><stop offset=".8" stopColor="#8c1f86" /></linearGradient><linearGradient id="s80" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe066" /><stop offset="1" stopColor="#ff3d8b" /></linearGradient></defs>
    <rect width="400" height="250" fill="url(#e80)" /><circle cx="200" cy="130" r="92" fill="url(#s80)" />{[120, 138, 155, 171, 186].map((y, i) => <rect key={y} x="90" y={y} width="220" height={2.5 + i * 1.8} fill="#66196f" />)}
    <rect y="200" width="400" height="50" fill="#140a33" /><path d={"M0 200H400M0 210H400M0 224H400M0 243H400" + Array.from({ length: 17 }, (_, i) => `M${200 + (i - 8) * 26} 200L${200 + (i - 8) * 70} 250`).join("")} stroke="#36e0e8" strokeWidth="1.3" fill="none" /></>,
  1990: <><rect width="400" height="250" fill="#14a098" /><path d="M0 0H170L90 205H0Z" fill="#6d3fa0" /><path d="M248 40Q262 20 276 40T304 40T332 40T360 40" fill="none" stroke="#ffd23f" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /><path d="M36 58L52 30L68 58ZM352 96L364 118L340 118Z" fill="#ff5c8a" /><circle cx="118" cy="44" r="14" fill="none" stroke="#ffd23f" strokeWidth="7" />
    <path d="M24 130L40 116L56 130L72 116L88 130" fill="none" stroke="#7df0e6" strokeWidth="6" />{[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <circle key={i} cx={210 + (i % 3) * 14} cy={84 + Math.floor(i / 3) * 14} r="3.4" fill="#f7f4e9" />)}<rect y="205" width="400" height="45" fill="#2b2350" /></>,
  2000: <><defs><radialGradient id="b00" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fff" /><stop offset=".45" stopColor="#a8d8f0" /><stop offset="1" stopColor="#3d8fc4" /></radialGradient><linearGradient id="g00" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dff2fb" /><stop offset="1" stopColor="#7fc0e2" /></linearGradient></defs>
    <rect width="400" height="250" fill="url(#g00)" />{[[70, 70, 44], [336, 58, 32], [150, 34, 17], [268, 110, 13], [376, 138, 21], [22, 150, 15], [226, 46, 9]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="url(#b00)" />)}<path d="M-10 168Q120 110 220 160T410 130" fill="none" stroke="#fff" strokeWidth="10" opacity=".7" /><rect y="205" width="400" height="45" fill="#8a98a3" /><rect y="205" width="400" height="6" fill="#dfe8ee" /></>,
  2010: <><rect width="400" height="250" fill="#f5cdb0" /><circle cx="292" cy="82" r="34" fill="#f7efe2" /><path d="M0 170L70 90L130 150L200 70L290 165L340 120L400 170V250H0Z" fill="#c08a86" /><path d="M0 190L60 140L120 185L190 130L260 190L330 150L400 192V250H0Z" fill="#7a6079" /><path d={[20, 44, 62, 330, 352, 384].map((x, i) => `M${x} ${205 - 34 - (i % 3) * 8}L${x + 11} 206H${x - 11}Z`).join("")} fill="#3d3a54" /><rect y="205" width="400" height="45" fill="#2f2d42" /></>,
  2020: <><defs><linearGradient id="g20" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0c1224" /><stop offset=".55" stopColor="#243c72" /><stop offset="1" stopColor="#0f7f86" /></linearGradient></defs><rect width="400" height="250" fill="url(#g20)" />
    {[150, 118, 86].map((r, i) => <rect key={r} x={200 - r * 1.25} y={140 - r * 0.92} width={r * 2.5} height={r * 2} rx={r * 0.35} fill="none" stroke={["#4de3d3", "#7d8cff", "#ff8fb1"][i]} strokeWidth={4 - i * 0.6} opacity={0.5 + i * 0.2} />)}<rect y="205" width="400" height="45" fill="#0a0e1a" /><path d="M0 206H400" stroke="#4de3d3" strokeWidth="2" /></>,
};

/** A deck car in front of its decade. Plain SVG, so the share card can draw it too. */
export const Screen = memo(function Screen({ car, move = "" }: { car: DeckCar; move?: string }) {
  return (
    <svg className="screen-art" viewBox="0 0 400 250" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      {SCENE[decadeOf(car)]}
      <g className={move}><g transform={`translate(${(400 - car.len * 0.95) / 2} 84) scale(.95)`}><SideArt car={car} /></g></g>
    </svg>
  );
});
