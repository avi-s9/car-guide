import { useCallback, useEffect, useState } from "react";
import { CarShape } from "./components/CarShape";
import { CarSheet } from "./components/CarSheet";
import { DriveIn } from "./components/DriveIn";
import { Finder } from "./components/Finder";
import { FunSign } from "./components/FunSign";
import { CaseFile } from "./components/CaseFile";
import { Compare } from "./components/Compare";
import { CompareBar } from "./components/CompareBar";
import { Inspect } from "./components/Inspect";
import { Life } from "./components/Life";
import { Lot } from "./components/Lot";
import { Quiz } from "./components/Quiz";
import { Results } from "./components/Results";
import { Shortlist } from "./components/Shortlist";
import { SideCar } from "./components/SideCar";
import { DuoPage, TastePage } from "./components/TastePage";
import { Used } from "./components/Used";
import { CARS, byId, type Car } from "./lib/cars";
import { blank, finderHash, finderProfile, readFinder, type Found } from "./lib/finder";
import { mattersFrom, saveMatters } from "./lib/priorities";
import { decodeAnswers, encodeAnswers, type Answers } from "./lib/quiz";
import { SITE, readHash, resultHash, track } from "./lib/site";

import { readCompare } from "./lib/compare";
import { readLife, type Opened } from "./lib/life";
import { deckById } from "./lib/deck";
import { duoHash, myTaste, readTaste, saveTaste, tasteHash, type Seat } from "./lib/taste";
import { leadHash, readLead, type Lead } from "./lib/used";

type View = Seat | { at: "home" } | { at: "compare"; cars: Car[] } | { at: "life"; opened: Opened } | { at: "used" } | { at: "case"; lead: Lead } | { at: "check"; lead: Lead } | { at: "find" } | { at: "list"; found: Found } | { at: "quiz" } | { at: "result"; answers: Answers; mine: string | null; visiting: boolean };

const fromHash = (visiting: boolean): View => {
  const cars = readCompare(location.hash);
  if (cars) return { at: "compare", cars };
  const opened = readLife(location.hash);
  if (opened) return { at: "life", opened };
  const seat = readTaste(location.hash);
  if (seat) return seat;
  const used = readLead(location.hash);
  if (used) return used.at === "wall" ? { at: "used" } : used;
  const h = readHash(location.hash);
  const answers = h && decodeAnswers(h.answers);
  if (answers) return { at: "result", answers, mine: h!.mine && byId.has(h!.mine) ? h!.mine : null, visiting };
  const found = readFinder(location.hash);
  if (found) return { at: "list", found };
  if (location.hash === "#find") return { at: "find" };
  return location.hash === "#quiz" ? { at: "quiz" } : { at: "home" };
};
/** Results this browser produced itself, so reloading your own result does not call you "they". */
const own = {
  has: (h: string) => { try { return localStorage.getItem("blindspot-own") === h; } catch { return false; } },
  set: (h: string) => { try { localStorage.setItem("blindspot-own", h); } catch { /* private mode */ } },
};

function Home({ find, play }: { find: () => void; play: () => void }) {
  const [open, setOpen] = useState<Car | null>(null);
  const show = useCallback((c: Car) => setOpen(c), []);
  return (
    <main>
      <section className="hero">
        <div className="gantry">
          <div className="posted">
          <div className="sign big">
            <h1>Which car should you buy?</h1>
            <p>Tell us what you need. We check it against {CARS.length} new cars on sale in the US, not just the ones at your nearest dealer, and give you a shortlist worth test driving.</p>
            <button className="yellow" onClick={find}>Find the right car</button>
            <p className="fine">Eight plain questions. Skip any you like.</p>
          </div>
          <div className="hung">
            <a className="lifesign" href="#life" onClick={() => track("life_open")}>
              <span><b>Down to a few new ones?</b> See which you would still like after five years, a baby and a blizzard.</span>
              <strong>Try the life simulator</strong>
            </a>
            <a className="lifesign usedsign" href="#used" onClick={() => track("used_wall")}>
              <span><b>Looking at a used one?</b> Get its bad years, its recalls, and what to check when you see it.</span>
              <strong>Open its case file</strong>
            </a>
            <a className="lifesign showsign" href="#drive-in">
              <SideCar car={deckById.get("volvo-240")!} />
              <span><b>Know it when you see it?</b> Tap through 24 cars from eight decades, and get the new ones with your taste.</span>
              <strong>Go to the drive-in</strong>
            </a>
          </div>
          </div>
          <FunSign onPlay={play} />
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
          <p>Most people pick from whatever the closest dealer has out front. This is nearly every new model you can buy in the US. Tap any of them, or <a href="#find" onClick={find}>answer the questions</a> and see which ones light up.</p>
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
  const [draft, setDraft] = useState<{ found: Found; step: number; editing: boolean }>(() => ({ found: { ...blank(), taste: myTaste()?.taste.code }, step: 0, editing: false }));
  const find = () => { track("finder_start"); setDraft({ found: { ...blank(), taste: myTaste()?.taste.code }, step: 0, editing: false }); location.hash = "find"; };
  const showList = (f: Found) => { location.hash = finderHash(f); };
  const start = () => { track("quiz_start"); location.hash = "quiz"; };
  const done = (answers: Answers, mine: string | null) => {
    const h = resultHash(encodeAnswers(answers), mine);
    own.set(h);
    track("quiz_finish");
    location.hash = h;
  };
  return (
    <>
      <header className={["find", "used", "case", "drivein", "taste", "duo"].includes(view.at) ? "top dark" : "top"}><a href="#home">{SITE}</a>
        {view.at !== "find" && view.at !== "quiz" && view.at !== "drivein" && <nav>
          {view.at !== "list" && <a href="#find" onClick={find}>Find a car</a>}
          {view.at !== "used" && <a href="#used" onClick={() => track("used_wall")}>Used cars</a>}
          {view.at !== "life" && <a className="wide" href="#life">Life simulator</a>}
          {view.at !== "taste" && view.at !== "duo" && <a className="wide" href="#drive-in">Drive-in</a>}
          {view.at !== "result" && <a href="#quiz" onClick={() => track("quiz_start")}>Fun quiz</a>}
        </nav>}
      </header>
      {view.at === "home" && <Home find={find} play={start} />}
      {view.at === "find" && <Finder start={draft.found} at={draft.step} editing={draft.editing}
        onDone={(f) => { track("finder_finish"); const p = finderProfile(f); saveMatters(mattersFrom(p.weights, p.safe, p.calm), true); showList(f); }}
        onQuit={() => { if (draft.editing) showList(draft.found); else location.hash = "home"; }} />}
      {view.at === "list" && <Shortlist key={location.hash} found={view.found} onChange={showList} onRestart={find}
        onEdit={(step) => { setDraft({ found: view.found, step, editing: true }); location.hash = "find"; }} />}
      {view.at === "quiz" && <Quiz onDone={done} onQuit={() => { location.hash = "home"; }} />}
      {view.at === "result" && <Results key={location.hash} {...view} onRestart={start} />}
      {view.at === "compare" && <Compare key={location.hash} start={view.cars} />}
      {view.at === "used" && <Used />}
      {view.at === "case" && <CaseFile key={leadHash(view.lead)} lead={view.lead} />}
      {view.at === "check" && <Inspect key={leadHash(view.lead)} lead={view.lead} />}
      {view.at === "drivein" && <DriveIn key={location.hash} rival={view.rival} onQuit={() => { location.hash = "home"; }} onDone={(code) => {
        const name = myTaste()?.name ?? "";
        saveTaste(code, name);
        track("show_finish");
        const me = readTaste(tasteHash(code, name));
        location.hash = view.rival && me?.at === "taste" ? duoHash(me.who, view.rival) : tasteHash(code);
      }} />}
      {view.at === "taste" && (() => {
        const me = myTaste(), own = me?.taste.code === view.who.taste.code;
        return <TastePage key={location.hash} who={own ? { ...view.who, name: me!.name } : view.who} own={own} onPlay={() => { location.hash = "drive-in"; }} onFind={find} />;
      })()}
      {view.at === "duo" && <DuoPage key={location.hash} a={view.a} b={view.b} />}
      {view.at === "life" && <Life key={location.hash} opened={view.opened} />}
      <footer>
        <p><strong>Where this comes from.</strong> Starting prices come from makers' price lists, mostly as collected by <a href="https://www.carwhere.com/research/studies/cheapest-new-cars" target="_blank" rel="noreferrer">CarWhere Research</a> (CC BY 4.0, prices to November 2026), and each car names its own source. Crash ratings are from NHTSA. Owner complaints are from <a href="https://lemonindex.com/" target="_blank" rel="noreferrer">The Lemon Index</a> (CC BY 4.0). Prices change, so check before you go.</p>
        <p><strong>What is just us.</strong> The jokes, the drawings, and how sporty, comfortable, rugged, roomy, unusual, boxy or loud we think each car is. Nobody pays to be on the lot or to be lit up. Exotics, cargo vans, brands leaving the US and models with no published price are not here.</p>
      </footer>
      {(view.at === "home" || view.at === "result" || view.at === "list" || view.at === "taste" || view.at === "duo") && <CompareBar />}
    </>
  );
}
