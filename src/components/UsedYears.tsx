import { useEffect, useState } from "react";
import type { Car } from "../lib/cars";
import { loadUsed, usedOf, type UsedCar } from "../lib/used";
import { MoodKey, YearStrip } from "./YearStrip";

/** On a new car's sheet: the same car used, and which years to look for. */
export function UsedYears({ car }: { car: Car }) {
  const [found, setFound] = useState<UsedCar[]>([]);
  useEffect(() => {
    let live = true;
    loadUsed().then((f) => live && setFound(usedOf(f.cars, car))).catch(() => { /* the sheet is fine without it */ });
    return () => { live = false; };
  }, [car]);
  if (!found.length) return null;
  return (
    <section className="usedyears">
      <h3>Or buy it used</h3>
      <p>Years shaded by how much owners complain. Tap one to open its case file.</p>
      {found.map((u) => <div key={u.id}>{found.length > 1 && <h4>{u.name}</h4>}<YearStrip car={u} /></div>)}
      <MoodKey />
    </section>
  );
}
