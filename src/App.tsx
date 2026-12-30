import { useCallback, useEffect, useState } from "react";
import { CarShape } from "./components/CarShape";
import { CarSheet } from "./components/CarSheet";
import { Compare } from "./components/Compare";
import { CompareBar } from "./components/CompareBar";
import { Lot } from "./components/Lot";
import { Quiz } from "./components/Quiz";
import { Results } from "./components/Results";
import { CARS, byId, type Car } from "./lib/cars";
import { readCompare } from "./lib/compare";
import { decodeAnswers, encodeAnswers, type Answers } from "./lib/quiz";
import { SITE, readHash, resultHash, track } from "./lib/site";

type View = { at: "home" } | { at: "compare"; cars: Car[] } | { at: "quiz" } | { at: "result"; answers: Answers; mine: string | null; visiting: boolean };

const fromHash = (visiting: boolean): View => {
  const cars = readCompare(location.hash);
  if (cars) return { at: "compare", cars };
  const h = readHash(location.hash);
  const answers = h && decodeAnswers(h.answers);
  if (answers) return { at: "result", answers, mine: h!.mine && byId.has(h!.mine) ? h!.mine : null, visiting };
  return location.hash === "#quiz" ? { at: "quiz" } : { at: "home" };
};
/** Results this browser produced itself, so reloading your own result does not call you "they". */
const own = {
  has: (h: string) => { try { return localStorage.getItem("blindspot-own") === h; } catch { return false; } },
  set: (h: string) => { try { localStorage.setItem("blindspot-own", h); } catch { /* private mode */ } },
};

function Home({ go }: { go: () => void }) {
  const [open, setOpen] = useState<Car | null>(null);
  const show = useCallback((c: Car) => setOpen(c), []);
  return (
    <main>
      <section className="hero">
        <div className="gantry">
          <div className="sign big">
            <h1>Which car are you?</h1>
            <p>Ten quick questions, some of them serious. You get a license plate, a match, and the car you should never be allowed to own.</p>
            <button className="yellow" onClick={go}>Take the quiz</button>
          </div>
        </div>
        <div className="road" aria-hidden="true">
          <div className="lane l1"><CarShape cls="sport" paint="#E9563F" lit /></div>
          <div className="lane l2"><CarShape cls="van" paint="#F3C13A" lit /></div>
          <div className="lane l3"><CarShape cls="truck" paint="#EDE8DA" lit /></div>
          <div className="lane l4"><CarShape cls="small" paint="#7CC6F2" lit /></div>
        </div>
      </section>
      <section className="lotband home">
        <div className="lothead">
          <h2>There are {CARS.length} cars on this lot. How many did you consider?</h2>
          <p>Most people pick from whatever the closest dealer has out front. This is nearly every new model you can buy in the US. Tap any of them, or take the quiz and see which ones light up.</p>
        </div>
        <Lot onOpen={show} />
      </section>
      {open && <CarSheet key={open.id} car={open} result={null} mine={null} onClose={() => setOpen(null)} />}
    </main>
  );
}

export default function App() {
  const [view, setView] = useState<View>(() => fromHash(!own.has(location.hash)));
  useEffect(() => {
    const f = () => { setView(fromHash(!own.has(location.hash))); window.scrollTo(0, 0); };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  const start = () => { track("quiz_start"); location.hash = "quiz"; };
  const done = (answers: Answers, mine: string | null) => {
    const h = resultHash(encodeAnswers(answers), mine);
    own.set(h);
    track("quiz_finish");
    location.hash = h;
  };
  return (
    <>
      <header className="top"><a href="#home">{SITE}</a>{view.at === "home" && <a href="#quiz" onClick={() => track("quiz_start")}>Take the quiz</a>}</header>
      {view.at === "home" && <Home go={start} />}
      {view.at === "quiz" && <Quiz onDone={done} onQuit={() => { location.hash = "home"; }} />}
      {view.at === "result" && <Results key={location.hash} {...view} onRestart={start} />}
      {view.at === "compare" && <Compare key={location.hash} start={view.cars} />}
      <footer>
        <p><strong>Where this comes from.</strong> Starting prices come from makers' price lists, mostly as collected by <a href="https://www.carwhere.com/research/studies/cheapest-new-cars" target="_blank" rel="noreferrer">CarWhere Research</a> (CC BY 4.0, prices to November 2026), and each car names its own source. Crash ratings are from NHTSA. Prices change, so check before you go.</p>
        <p><strong>What is just us.</strong> The jokes, and how sporty, plush, rugged or unusual we think each car is. Nobody pays to be on the lot or to be lit up. Exotics, cargo vans, brands leaving the US and models with no published price are not here.</p>
      </footer>
      {(view.at === "home" || view.at === "result") && <CompareBar />}
    </>
  );
}
