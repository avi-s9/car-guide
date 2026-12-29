import { useEffect, useRef, useState } from "react";
import { CARS, money, nameOf } from "../lib/cars";
import { QUESTIONS, type Answers } from "../lib/quiz";
import { CarShape } from "./CarShape";

const STEPS = QUESTIONS.length + 1;

export function Quiz({ onDone, onQuit }: { onDone: (a: Answers, mine: string | null) => void; onQuit: () => void }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(() => QUESTIONS.map(() => null));
  const [find, setFind] = useState("");
  const [pressed, setPressed] = useState<number | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const timer = useRef<number>();
  const q = QUESTIONS[step];

  useEffect(() => { head.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); }, [step]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const pick = (i: number) => {
    if (pressed != null) return;
    setPressed(i);
    setAnswers((a) => a.map((v, k) => (k === step ? i : v)));
    timer.current = window.setTimeout(() => { setPressed(null); setStep((s) => s + 1); }, 260);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!q || e.metaKey || e.ctrlKey || e.altKey) return;
      const i = +e.key - 1;
      if (i >= 0 && i < q.options.length) pick(i);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });

  const words = find.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = words.length ? CARS.filter((c) => words.every((w) => nameOf(c).toLowerCase().includes(w))).slice(0, 6) : [];

  return (
    <main className="quiz">
      <div className="quiz-road" role="progressbar" aria-label="Quiz progress" aria-valuemin={1} aria-valuemax={STEPS} aria-valuenow={step + 1}>
        <div className="quiz-car" style={{ left: `calc(44px + (100% - 88px) * ${step / (STEPS - 1)})` }}>
          <CarShape cls="small" paint="#F3C13A" lit />
        </div>
      </div>
      <div className="posts">
        <section className="sign" key={step}>
          <h1 tabIndex={-1} ref={head}>{q ? q.ask : "Is there a car already in your head?"}</h1>
          <p>{q ? q.note : "Name it and we will show you what else you could get. We will be polite about it."}</p>
        </section>
        {q ? (
          <div className="exits">
            {q.options.map((o, i) => (
              <button key={o.text} className={"exit" + (pressed === i || (pressed == null && answers[step] === i) ? " on" : "")} onClick={() => pick(i)}>
                <span>{o.text}</span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18L17 7M8 6h10v10" /></svg>
              </button>
            ))}
          </div>
        ) : (
          <div className="mine">
            <label htmlFor="mine">Make or model</label>
            <input id="mine" value={find} onChange={(e) => setFind(e.target.value)} placeholder="RAV4, Civic, that one Kia…" autoComplete="off" />
            {hits.map((c) => (
              <button key={c.id} className="exit" onClick={() => onDone(answers, c.id)}>
                <span>{nameOf(c)}</span><small>from {money(c.price)}</small>
              </button>
            ))}
            {words.length > 0 && !hits.length && <p className="nohit">Not on our lot of new cars. It may be discontinued, used-only or missing a published price.</p>}
            <button className="yellow" onClick={() => onDone(answers, null)}>No, show me my car</button>
          </div>
        )}
        <button className="back" onClick={() => (step ? setStep(step - 1) : onQuit())}>Back</button>
      </div>
    </main>
  );
}
