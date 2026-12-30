import { byId, type Car } from "./cars.ts";

export const MOST = 4;
/** Comparisons live at #compare-<id>,<id>. Unknown and repeated ids are dropped. */
export const compareHash = (ids: string[]) => "#compare" + (ids.length ? "-" + ids.join(",") : "");
export function readCompare(hash: string): Car[] | null {
  const m = decodeURIComponent(hash).match(/^#compare(?:-([a-z0-9,-]*))?$/);
  if (!m) return null;
  return [...new Set((m[1] ?? "").split(","))].flatMap((id) => byId.get(id) ?? []).slice(0, MOST);
}
