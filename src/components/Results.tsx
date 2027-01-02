import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CARS, byId, list, money, nameOf, sticker, type Car } from "../lib/cars";
import { compareHash } from "../lib/compare";
import { neverWhy, profileFrom, rank, versus, whyNo, whyYes, type Ranked } from "../lib/match";
import { mattersFrom, saveMatters } from "../lib/priorities";
import { plateFor } from "../lib/plates";
import { encodeAnswers, type Answers } from "../lib/quiz";
import { applyTweaks, understand, type Tweak } from "../lib/refine";
import { myTaste } from "../lib/taste";
import { resultHash, shareUrl, track } from "../lib/site";
import { CarShape, paintOf } from "./CarShape";
import { CarSheet } from "./CarSheet";
import { LifeCall } from "./LifeCall";
import { Lot } from "./Lot";
import { PlateArt } from "./PlateArt";
import { Relaxed } from "./Relaxed";
import { ShareBox } from "./ShareBox";

function Pick({ mark, kind, r, why, onOpen }: { mark: string; kind: string; r: Ranked; why: string[]; onOpen: (c: Car) => void }) {
  return (
    <article className={"pickcard k-" + mark}>
      <div className="art"><CarShape cls={r.car.cls} paint={paintOf(r.car.powers[0])} lit={mark !== "X"} /></div>
      <h3>{kind}</h3>
      <h2>{nameOf(r.car)}</h2>
      <p className="from">from {money(sticker(r.car))} {r.car.delivery == null ? "plus delivery" : "with delivery"}</p>
      <p>{r.car.line}</p>
      <ul>{why.map((w) => <li key={w}>{w}</li>)}</ul>
      <button className="link" onClick={() => onOpen(r.car)}>Details and sources</button>
    </article>
  );
}

export function Results({ answers, mine, visiting, onRestart }: { answers: Answers; mine: string | null; visiting: boolean; onRestart: () => void }) {
  const base = useMemo(() => profileFrom(answers), [answers]);
  const plate = useMemo(() => plateFor(base.weights), [base]);
  // The quiz result stays put. Typing on the lot changes the lot and its blind spots.
  const first = useMemo(() => rank(base, mine), [base, mine]);
  const [tweaks, setTweaks] = useState<Tweak[]>([]);
  const [text, setText] = useState("");
  const [missed, setMissed] = useState("");
  const [open, setOpen] = useState<Car | null>(null);
  // Only the lot moves with taste. The quiz result itself stays what the link says.
  const taste = useMemo(() => (visiting ? null : myTaste()?.taste ?? null), [visiting]);
  const [tasted, setTasted] = useState(true);
  const using = tasted ? taste : null;
  const now = useMemo(() => (tweaks.length || using ? rank({ ...applyTweaks(base, tweaks), taste: using }, mine) : first), [base, tweaks, mine, first, using]);
  const ranked = useMemo(() => new Map(now.all.map((r) => [r.car.id, r])), [now]);
  const marks = useMemo(() => {
    const m = new Map<string, string>();
    if (now.best) m.set(now.best.car.id, "A");
    if (now.wildcard) m.set(now.wildcard.car.id, "B");
    now.blindSpots.forEach((b, i) => m.set(b.car.id, String(i + 1)));
    if (mine) m.set(mine, "You");
    return m;
  }, [now, mine]);
  const show = useCallback((c: Car) => setOpen(c), []);
  const mineCar = mine ? byId.get(mine)! : null;
  const compare = mineCar ?? now.best!.car;
  const diffs = now.blindSpots.map((b) => versus(b.car, compare));

  // So a comparison opened from here leads with what these answers care about.
  useEffect(() => { if (!visiting) saveMatters(mattersFrom(base.weights), true); }, [base, visiting]);

  const lot = useRef<HTMLElement>(null);
  useEffect(() => {
    const seen = new IntersectionObserver((e) => { if (e[0].isIntersecting) { track("map_view"); seen.disconnect(); } }, { threshold: 0.1 });
    seen.observe(lot.current!);
    return () => seen.disconnect();
  }, []);

  const refine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const got = understand(text);
    if (!got.length) { setMissed("That one went over our heads. Try a price, a number of seats, “bad knees”, “tows a boat” or “no SUVs”."); return; }
    track("refine");
    setTweaks((old) => [...old.filter((o) => !got.some((g) => g.key === o.key)), ...got]);
    setText(""); setMissed("");
  };

  const best = first.best!, wild = first.wildcard;
  // Their own car if they named one, otherwise something they had not thought of.
  const lineup = [best.car, wild?.car, mineCar ?? first.blindSpots[0]?.car].filter((c, i, a): c is Car => !!c && a.indexOf(c) === i);
  const cardPicks = [
    { label: "My car", name: nameOf(best.car) },
    ...(wild ? [{ label: "My wildcard", name: nameOf(wild.car) }] : []),
    { label: "Never let me buy", name: nameOf(first.never.car) },
  ];
  return (
    <main>
      <section className="tail">
        <div className="lamp" /><PlateArt plate={plate} /><div className="lamp" />
      </section>
      <section className="who">
        <h1>{visiting ? `They are ${plate.name}` : `You are ${plate.name}`}</h1>
        <p>{plate.say}</p>
        {visiting && <button className="yellow" onClick={onRestart}>Find out which car I am</button>}
      </section>
      <section className="picks">
        <Relaxed r={first} />
        <div className="pickgrid">
          <Pick mark="A" kind={visiting ? "Their car" : "Your car"} r={best} why={whyYes(best.car, first.profile)} onOpen={show} />
          {wild && <Pick mark="B" kind="The wildcard" r={wild} why={[...whyYes(wild.car, first.profile).slice(0, 2), ...versus(wild.car, best.car).slice(0, 1).map((d) => d.text)]} onOpen={show} />}
          <Pick mark="X" kind="Should never own" r={first.never} why={[neverWhy(first.never.car, first.profile)]} onOpen={show} />
        </div>
        {lineup.length > 1 && <div className="lineup">
          <h2>Cheap to buy, but cheap to keep?</h2>
          <p>See five years of costs for the {list(lineup.map(nameOf))}.</p>
          <a className="yellow" href={compareHash(lineup.map((c) => c.id))}>Compare them side by side</a>
        </div>}
      </section>
      <LifeCall cars={lineup} people={base.need.seats === 5 ? 4 : Math.max(2, base.need.seats)} title={visiting ? `Would the ${best.car.model} survive their life?` : `Could you live with the ${best.car.model}?`} />
      <section className="lotband" ref={lot} id="lot">
        <div className="lothead">
          <h2>{now.fits.length} of {CARS.length} new cars still have their lights on</h2>
          <p>Every spot is a model you can buy new. The dark ones do not fit, and tapping one tells you why.{mineCar && ` Yours is marked “You”.`}</p>
          <form onSubmit={refine}>
            <label htmlFor="refine">Tell us more in your own words</label>
            <div className="row">
              <input id="refine" value={text} onChange={(e) => setText(e.target.value)} placeholder="Bad knees, a big dog, under $35k" autoComplete="off" />
              <button className="yellow">Update the lot</button>
            </div>
          </form>
          <p role="status" className="missed">{missed}</p>
          {tweaks.length > 0 && <div className="tags"><span>We heard:</span>{tweaks.map((t) => (
            <button key={t.key} onClick={() => setTweaks((o) => o.filter((x) => x.key !== t.key))} aria-label={`Remove ${t.label}`}>{t.label}
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>))}</div>}
          {tweaks.length > 0 && <Relaxed r={now} />}
          {!visiting && <div className="tastebar">{taste
            ? <><p>{using ? <>The blind spots below lean toward your drive-in taste, <b>{taste.feature.title}</b>.</> : <>Your drive-in taste, <b>{taste.feature.title}</b>, is not counted here.</>}</p><button onClick={() => { track("taste_used"); setTasted(!tasted); }}>{using ? "Leave taste out" : "Add my taste"}</button></>
            : <><p>Want blind spots you would also love the look of? React to 24 cars from eight decades.</p><a href="#drive-in">Go to the drive-in</a></>}</div>}
        </div>
        {now.blindSpots.length > 0 && <div className="blind">
          <h2>{visiting ? "Their" : "Your"} blind spots</h2>
          <p>Good fits that are not among the best sellers, next to the {nameOf(compare)}.</p>
          <ol>{now.blindSpots.map((b, i) => (
            <li key={b.car.id}>
              <b className="num">{i + 1}</b>
              <h3>{nameOf(b.car)}</h3>
              <p>{b.car.line}</p>
              <p><strong>For:</strong> {[...whyYes(b.car, now.profile).slice(0, 2), ...diffs[i].filter((d) => d.good !== false).slice(0, 2).map((d) => d.text)].join(". ")}.</p>
              <p><strong>Against:</strong> {[...diffs[i].filter((d) => d.good === false).slice(0, 2).map((d) => d.text), ...whyNo(b.car, now.profile).slice(0, 1)].join(". ")}.</p>
              <button className="link" onClick={() => show(b.car)}>Details and sources</button>
            </li>))}</ol>
        </div>}
        <Lot ranked={ranked} marks={marks} onOpen={show} />
      </section>
      <ShareBox plate={plate} picks={cardPicks} url={shareUrl(plate.slug, resultHash(encodeAnswers(answers), mine))} />
      <section className="bridge">
        <div>
          <h2>{visiting ? "Need a real car, not a personality?" : "That was the fun one. Buying for real?"}</h2>
          <p>Answer eight plain questions about budget, space and fuel, and get a shortlist worth test driving.</p>
        </div>
        <a className="yellow" href="#find" onClick={() => track("finder_start")}>Find the right car</a>
      </section>
      <p className="again"><button className="ghost" onClick={onRestart}>{visiting ? "Take the quiz" : "Take it again"}</button></p>
      {open && <CarSheet key={open.id} car={open} result={now} ranked={ranked.get(open.id)} mine={mine} onClose={() => setOpen(null)} />}
    </main>
  );
}
