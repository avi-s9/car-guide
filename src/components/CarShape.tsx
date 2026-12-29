import type { CarClass, Power } from "../lib/cars";

/** Cars from above, nose up, 40 wide by 72 tall. */
const BODY: Record<CarClass, { d: string; glass: string[]; extra?: string }> = {
  small: { d: "M10 16Q10 9 20 9T30 16L31 58Q31 64 20 64T9 58Z", glass: ["M12 27Q20 22 28 27L26 34H14Z", "M14 55H26L28 60Q20 62 12 60Z"] },
  sedan: { d: "M10 11Q11 4 20 4T30 11L31 62Q30 69 20 69T9 62Z", glass: ["M12 25Q20 20 28 25L26 32H14Z", "M14 51H26L28 57Q20 59 12 57Z"] },
  sport: { d: "M11 14Q13 6 20 6T29 14L30 30 32 48 31 61Q29 66 20 66T9 61L8 48 10 30Z", glass: ["M12 33Q20 27 28 33L26 40H14Z", "M14 51H26L27 56Q20 58 13 56Z"] },
  csuv: { d: "M9 13Q9 6 20 6T31 13L32 60Q32 66 20 66T8 60Z", glass: ["M11 23Q20 18 29 23L27 31H13Z", "M13 60H27L28 63Q20 64 12 63Z"] },
  msuv: { d: "M8 11Q8 4 20 4T32 11L33 62Q33 68 20 68T7 62Z", glass: ["M10 21Q20 16 30 21L28 29H12Z", "M12 62H28L29 65Q20 66 11 65Z"] },
  suv3: { d: "M7 9Q7 2 20 2T33 9L34 64Q34 70 20 70T6 64Z", glass: ["M9 19Q20 14 31 19L29 27H11Z", "M11 64H29L30 67Q20 68 10 67Z"], extra: "M11 33V58M29 33V58" },
  van: { d: "M8 10Q9 2 20 2T32 10L34 64Q34 70 20 70T6 64Z", glass: ["M9 15Q20 8 31 15L29 25H11Z", "M11 64H29L30 67Q20 68 10 67Z"] },
  truck: { d: "M7 9Q7 2 20 2T33 9V68Q33 70 31 70H9Q7 70 7 68Z", glass: ["M9 19Q20 14 31 19L29 26H11Z"], extra: "M10 43H30V67H10ZM15 45V65M20 45V65M25 45V65" },
};
const PAINT: Record<Power, string> = { g: "#EDE8DA", h: "#F3C13A", p: "#F3C13A", e: "#7CC6F2", f: "#7CC6F2" };
/** Colour says what the priced version runs on. */
export const paintOf = (p: Power) => PAINT[p];

export function CarShape({ cls, paint, lit }: { cls: CarClass; paint: string; lit?: boolean }) {
  const b = BODY[cls];
  return (
    <svg viewBox="0 -14 40 86" aria-hidden="true" className="carshape">
      {lit && <path d="M11 6L5 -14H18L16 6ZM29 6L35 -14H22L24 6Z" fill="#FFE9A3" opacity=".75" />}
      <path d={b.d} fill="#000" opacity=".3" transform="translate(3 2)" />
      <path d={b.d} fill={paint} />
      {b.glass.map((g) => <path key={g} d={g} fill="#22303C" />)}
      {b.extra && <path d={b.extra} fill="none" stroke="#000" strokeOpacity=".4" strokeWidth="1.4" />}
      <path d="M10 10L15 7M30 10L25 7" stroke={lit ? "#FFF6D6" : "#8b8b86"} strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
