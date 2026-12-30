import { useSyncExternalStore } from "react";
import { byId } from "./cars";
import { MOST } from "./compare";

/** Cars set aside to compare, kept in this browser only. */
const KEY = "blindspot-compare";
const load = () => { try { return (JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]).filter((id) => byId.has(id)).slice(0, MOST); } catch { return []; } };
let ids: string[] = load();
const heard = new Set<() => void>();

export function setPicks(next: string[]) {
  ids = next;
  try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* private mode */ }
  heard.forEach((f) => f());
}
export const togglePick = (id: string) => setPicks(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(0, MOST));
export const usePicks = () => useSyncExternalStore((f) => { heard.add(f); return () => heard.delete(f); }, () => ids);
