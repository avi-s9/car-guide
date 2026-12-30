import { byId } from "../lib/cars";
import { compareHash } from "../lib/compare";
import { setPicks, usePicks } from "../lib/picks";

/** Stays at the bottom of the screen while there are cars set aside to compare. */
export function CompareBar() {
  const ids = usePicks();
  if (!ids.length) return null;
  return (
    <>
      <div className="cbar-room" />
      <aside className="cbar" aria-label="Cars to compare">
        <p>{ids.map((id) => byId.get(id)!.model).join(", ")}</p>
        <button className="link" onClick={() => setPicks([])}>Clear</button>
        {ids.length > 1 ? <a className="yellow" href={compareHash(ids)}>Compare {ids.length}</a> : <span>Add one more</span>}
      </aside>
    </>
  );
}
