import { useEffect, useMemo, useRef, useState } from "react";
import { CARS, byId, money, nameOf } from "../lib/cars";
import { ASKS, FINDER_STEPS, MAX_MINE, fitting, type Found } from "../lib/finder";
import { MiniLot } from "./MiniLot";

interface Props {
  start: Found;
  at: number;
  /** Changing one answer from the shortlist, so go straight back afterwards. */
  editing: boolean;
  onDone: (f: Found) => void;
  onQuit: () => void;
}

/** Questions where each answer sets a hard limit, so a count next to it means something. */
const COUNTED = new Set(["budget", "seats", "body", "fuel", "awd"]);

export function Finder({ start, at, editing, onDone, onQuit }: Props) {
  const [found, setFound] = useState(start);
  const [step, setStep] = useState(at);
  const [find, setFind] = useState("");
  const head = useRef<HTMLHeadingElement>(null);
  const q = ASKS[step];
  const picked = found.picks[step] ?? [];
  const last = step === FINDER_STEPS - 1;
  const lit = useMemo(() => fitting(found), [found]);

  useEffect(() => { head.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); }, [step]);

  const withPicks = (v: number[]): Found => ({ ...found, picks: found.picks.map((p, i) => (i === step ? v : p)) });
  const counts = q && COUNTED.has(q.id) ? q.options.map((_, i) => fitting(withPicks([i])).size) : null;
  const next = (f: Found) => { if (editing || last) onDone(f); else setStep(step + 1); };

  const pick = (i: number) => {
    if (q.max === 1) { const f = withPicks([i]); setFound(f); next(f); return; }
    if (picked.includes(i)) setFound(withPicks(picked.filter((x) => x !== i)));
    else if (picked.length < q.max) setFound(withPicks([...picked, i].sort((a, b) => a - b)));
  };

  const words = find.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = words.length ? CARS.filter((c) => !found.mine.includes(c.id) && words.every((w) => nameOf(c).toLowerCase().includes(w))).slice(0, 6) : [];
  const setMine = (mine: string[]) => { setFound({ ...found, mine }); setFind(""); };
  const empty = q ? !picked.length : !found.mine.length;

  return (
    <main className="finder">
      <div className="finder-lot">
        <MiniLot lit={lit} />
        <p role="status">{lit.size
          ? <><strong>{lit.size}</strong> of {CARS.length} new cars still fit</>
          : "No car fits all of that. Carry on and we will show you what to change."}</p>
      </div>
      <div className="posts">
        <p className="step">{editing ? "Change an answer" : `Question ${step + 1} of ${FINDER_STEPS}`}</p>
        <h1 tabIndex={-1} ref={head}>{q ? q.ask : "Which cars are you already considering?"}</h1>
        <p>{q ? q.note : `Add up to ${MAX_MINE}. We will show how they measure up against the rest.`}</p>
        {q ? (
          <div className="choices" role="group" aria-label={q.ask}>
            {q.options.map((o, i) => (
              <button key={o.text} className={"choice" + (q.max > 1 ? " many" : "")} aria-pressed={picked.includes(i)}
                disabled={q.max > 1 && picked.length >= q.max && !picked.includes(i)} onClick={() => pick(i)}>
                <i aria-hidden="true" /><span>{o.text}</span>
                {counts && <small>{counts[i]} {counts[i] === 1 ? "car" : "cars"}</small>}
              </button>
            ))}
          </div>
        ) : (
          <div className="mine">
            {found.mine.length > 0 && <div className="chips">{found.mine.map((id) => (
              <button key={id} onClick={() => setMine(found.mine.filter((x) => x !== id))} aria-label={`Remove ${nameOf(byId.get(id)!)}`}>
                {nameOf(byId.get(id)!)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>))}</div>}
            {found.mine.length < MAX_MINE && <>
              <label htmlFor="considering">Make or model</label>
              <input id="considering" value={find} onChange={(e) => setFind(e.target.value)} placeholder="RAV4, Civic, Telluride" autoComplete="off" />
              {hits.map((c) => (
                <button key={c.id} className="choice" onClick={() => setMine([...found.mine, c.id])}>
                  <span>{nameOf(c)}</span><small>from {money(c.price)}</small>
                </button>
              ))}
              {words.length > 0 && !hits.length && <p>We do not have that one. It may be discontinued, sold only used, or missing a published price.</p>}
            </>}
          </div>
        )}
        <div className="finder-nav">
          <button className="back" onClick={() => (step && !editing ? setStep(step - 1) : onQuit())}>{editing ? "Cancel" : "Back"}</button>
          <button className="yellow" onClick={() => next(found)}>
            {editing ? "Update my shortlist" : last ? "Show my shortlist" : empty ? "Skip" : "Next"}
          </button>
        </div>
      </div>
    </main>
  );
}
