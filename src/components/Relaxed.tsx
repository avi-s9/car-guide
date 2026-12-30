import { list } from "../lib/cars";
import type { Result } from "../lib/match";

const GAVE: Record<Result["relaxed"][number], string> = {
  fuel: "how it is fueled",
  powers: "fuel type",
  awd: "all-wheel drive",
  plug: "having a plug at home",
  classes: "body type",
  budget: "your price limit",
};

export function Relaxed({ r }: { r: Pick<Result, "relaxed"> }) {
  if (!r.relaxed.length) return null;
  return <p className="relaxed">No new car on sale fits everything you asked for, so we bent on {list(r.relaxed.map((x) => GAVE[x]))}.
    {r.relaxed.includes("budget") && " A used one may fit your price."}</p>;
}
