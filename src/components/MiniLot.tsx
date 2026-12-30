import { CARS, CLASS_ORDER } from "../lib/cars";
import { paintOf } from "./CarShape";

const ORDER = CLASS_ORDER.flatMap((cls) => CARS.filter((c) => c.cls === cls).sort((a, b) => a.price - b.price));

/** Every car on the lot as a dot. The ones that are ruled out switch off. */
export function MiniLot({ lit }: { lit: Set<string> }) {
  return (
    <div className="minilot" aria-hidden="true">
      {ORDER.map((c) => <i key={c.id} className={lit.has(c.id) ? "" : "off"} style={{ background: paintOf(c.powers[0]) }} />)}
    </div>
  );
}
