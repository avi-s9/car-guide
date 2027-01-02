import { useEffect, useMemo, useRef, useState } from "react";
import { CARS, CLASS_ONE, list, money, nameOf, withDelivery, type Car } from "../lib/cars";
import { compareHash } from "../lib/compare";
import { DECADES, DECK, decadeOf } from "../lib/deck";
import { drawPoster } from "../lib/postercard";
import { FRAMED, featureUrl, track } from "../lib/site";
import { DIMS, ENDS, duo, duoHash, echo, myTaste, placeOf, proof, pulls, saveTaste, shared, showing, tasteHash, tidyName, versusHash, type Dim, type Duo, type Limits, type Taste, type Who } from "../lib/taste";
import { CarShape, paintOf } from "./CarShape";
import { CarSheet } from "./CarSheet";
import { Poster } from "./Poster";
import { SideCar } from "./SideCar";

const BUDGETS = [30000, 40000, 55000, 80000, Infinity], SEATS = [1, 5, 7];
const PER_PAGE = 6;

export function LimitRow({ l, set }: { l: Limits; set: (l: Limits) => void }) {
  return (
    <div className="limits">
      <label>Most you would spend<select value={l.budget} onChange={(e) => set({ ...l, budget: +e.target.value })}>{BUDGETS.map((b) => <option key={b} value={b}>{Number.isFinite(b) ? money(b) : "Any price"}</option>)}</select></label>
      <label>Seats<select value={l.seats} onChange={(e) => set({ ...l, seats: +e.target.value })}>{SEATS.map((s) => <option key={s} value={s}>{s === 1 ? "Any number" : `${s} or more`}</option>)}</select></label>
    </div>
  );
}

const price = (c: Car) => `${c.delivery == null ? "About " : "From "}${money(c.delivery == null ? Math.round(withDelivery(c) / 100) * 100 : withDelivery(c))} with delivery`;

function NewCar({ car, onOpen, children }: { car: Car; onOpen: (c: Car) => void; children: React.ReactNode }) {
  return (
    <li>
      <div className="art"><CarShape cls={car.cls} paint={paintOf(car.powers[0])} lit /></div>
      <h3>{nameOf(car)}</h3>
      <p className="from">{price(car)}. {CLASS_ONE[car.cls][0].toUpperCase() + CLASS_ONE[car.cls].slice(1)}{!car.popular && ", and not a best seller"}.</p>
      {children}
      <button className="link" onClick={() => onOpen(car)}>Details, sources and dealers</button>
    </li>
  );
}

/** One line per dimension, with a marker for each person. */
function Dials({ people }: { people: { taste: Taste; name: string }[] }) {
  const at = people.map((p) => new Map(pulls(p.taste).map((x) => [x.dim, x.at])));
  const order = people.length === 1 ? pulls(people[0].taste).map((p) => p.dim) : [...DIMS].sort((a: Dim, b: Dim) => Math.abs(at[0].get(a)! - at[1].get(a)!) - Math.abs(at[0].get(b)! - at[1].get(b)!));
  const words = (d: Dim, v: number) => (Math.abs(v) < 0.2 ? "no strong pull" : `${Math.abs(v) < 0.55 ? "a little" : "strongly"} toward ${ENDS[d][v > 0 ? 1 : 0].toLowerCase()}`);
  return (
    <ul className="dials">{order.map((d) => (
      <li key={d}>
        <span>{ENDS[d][0]}</span>
        <div className="dial" role="img" aria-label={people.map((p, i) => `${p.name}: ${words(d, at[i].get(d)!)}`).join(". ")}>
          {people.length === 2 && <i className="gap" style={{ left: `${50 + Math.min(at[0].get(d)!, at[1].get(d)!) * 46}%`, width: `${Math.abs(at[0].get(d)! - at[1].get(d)!) * 46}%` }} />}
          {people.map((p, i) => <b key={i} className={"p" + i} style={{ left: `${50 + at[i].get(d)! * 46}%` }} />)}
        </div>
        <span>{ENDS[d][1]}</span>
      </li>))}</ul>
  );
}

const WORD = ["Not shown", "Passed", "Nice", "Wanted"];
function Lineup({ taste }: { taste: Taste }) {
  return (
    <ol className="eras">{DECADES.map((d) => (
      <li key={d}><h3>{d}s</h3><ul>{DECK.map((c, i) => decadeOf(c) === d && (
        <li key={c.id} className={"r" + taste.reactions[i]}><SideCar car={c} /><p>{c.short} <small>{WORD[taste.reactions[i]]}</small></p></li>))}</ul></li>))}</ol>
  );
}

/** Copy, share or save, with a name if they want one. */
function Spread({ who, next, rename }: { who: Who; next: string[]; rename: (n: string) => void }) {
  const [img, setImg] = useState(""), [said, setSaid] = useState("");
  const art = useRef<HTMLDivElement>(null);
  const key = next.join();
  useEffect(() => {
    let live = true;
    const wait = setTimeout(() => { const svg = art.current?.querySelector("svg"); if (svg) drawPoster(who, svg, next).then((c) => live && setImg(c.toDataURL("image/png"))).catch(() => { /* the poster on the page still stands */ }); }, 250);
    return () => { live = false; clearTimeout(wait); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [who.taste, who.name, key]);
  const url = featureUrl(who.taste.feature.slug, tasteHash(who.taste.code, who.name));
  const text = `My taste in cars is a movie called “${who.taste.feature.title}”, starring the ${who.taste.star.year} ${who.taste.star.name}. See if yours matches:`;
  const copy = async () => { track("taste_share", { how: "copy" }); try { await navigator.clipboard.writeText(`${text} ${url}`); setSaid("Copied. Send it to someone with opinions."); } catch { setSaid(url); } };
  const share = async () => {
    track("taste_share", { how: "system" });
    try {
      const files = img ? [new File([await (await fetch(img)).blob()], `${who.taste.feature.slug}.png`, { type: "image/png" })] : [];
      await navigator.share(files.length && navigator.canShare?.({ files }) ? { text, url, files } : { text, url });
    } catch (e) { if ((e as Error).name !== "AbortError") copy(); }
  };
  return (
    <section className="invite">
      <div className="invite-pic" ref={art}><Poster who={who} /></div>
      <div>
        <h2>Who do you argue about cars with?</h2>
        <p>Send them your poster. They watch the same 24 cars, and then you both see where your tastes meet, what you would fight over, and which new cars you would both like.</p>
        <label>Your first name, if you want it on there<input value={who.name} maxLength={14} autoComplete="given-name" onChange={(e) => rename(e.target.value)} placeholder="Optional" /></label>
        <div className="row">
          {!FRAMED && "share" in navigator && <button className="yellow" onClick={share}>Share my taste</button>}
          <button className="yellow" onClick={copy}>Copy my link</button>
          {!FRAMED && img && <a className="ghost" href={img} download={`${who.taste.feature.slug}.png`} onClick={() => track("taste_share", { how: "picture" })}>Save the poster</a>}
        </div>
        <p role="status" className="said">{said}</p>
        <p className="fine">The link carries your 24 taps and the name you type. Apart from that, your taps stay in this browser.</p>
      </div>
    </section>
  );
}

export function TastePage({ who: opened, own, onPlay, onFind }: { who: Who; own: boolean; onPlay: () => void; onFind: () => void }) {
  const [name, setName] = useState(opened.name);
  const who = useMemo(() => ({ taste: opened.taste, name: own ? tidyName(name) : opened.name }), [opened, own, name]);
  const t = who.taste;
  const [limits, setLimits] = useState<Limits>({ budget: 55000, seats: 1 });
  const [open, setOpen] = useState<Car | null>(null);
  const cars = useMemo(() => showing(t, limits, PER_PAGE), [t, limits]);
  const facts = useMemo(() => proof(t), [t]);
  const me = own ? null : myTaste();
  const they = who.name || "They", their = who.name ? `${who.name}'s` : "Their";
  return (
    <main className="taste">
      <section className="premiere">
        <Poster who={who} />
        <div>
          <p className="kicker">{own ? "Your taste in cars" : `${their} taste in cars`}</p>
          <h1>{t.feature.title}</h1>
          <p className="saying">{t.feature.say}</p>
          {facts.length > 0 && <p className="proof"><strong>How we know:</strong> {own ? "you" : they === "They" ? "they" : they} {list(facts.map((f) => f.text))} cars.</p>}
          {own ? <div className="row"><a className="yellow" href="#new-cars" onClick={(e) => { e.preventDefault(); document.getElementById("new-cars")!.scrollIntoView({ behavior: "smooth" }); }}>See new cars you would love</a></div>
            : <div className="row">
              {me ? <a className="yellow" href={duoHash(me, who)}>Compare with my taste</a> : <a className="yellow" href={versusHash(who)}>See if we agree</a>}
              {!me && <span className="fine">24 cars, one tap each, about a minute.</span>}
            </div>}
        </div>
      </section>
      <section className="newcars" id="new-cars">
        <h2>{own ? "You can buy this taste new" : `New cars ${who.name || "they"} would love`}</h2>
        <p>Out of {CARS.length} new cars on sale, these come closest in looks and character. One from each brand.</p>
        <LimitRow l={limits} set={setLimits} />
        <ul className="newgrid">{cars.map((c) => {
          const e = echo(c, t);
          return <NewCar key={c.id} car={c} onOpen={setOpen}>{e ? <p><strong>Because {own ? "you" : who.name || "they"} wanted the {e.car.short}.</strong> This is also {e.how.join(" and ")}.</p> : <p>{c.line}</p>}</NewCar>;
        })}</ul>
        {!cars.length && <p>No new car fits that. Try a higher price.</p>}
        {own && <div className="onward">
          <div><h3>Now make it practical</h3><p>Looks are half of it. Answer eight plain questions about money, people and fuel, and your taste breaks the ties.</p></div>
          <div className="row"><button className="yellow" onClick={onFind}>Find my car with my taste</button>
            {cars.length > 1 && <a className="ghost" href={compareHash(cars.slice(0, 3).map((c) => c.id))}>Compare the top {Math.min(3, cars.length)}</a>}</div>
        </div>}
      </section>
      <section className="inside">
        <div><h2>What pulls {own ? "you" : who.name || "them"} in</h2><p>Strongest first. A marker in the middle means it did not sway {own ? "you" : "them"} either way.</p></div>
        <Dials people={[{ taste: t, name: own ? "You" : they }]} />
      </section>
      <section className="reelback">
        <h2>{own ? "Your" : their} eight decades</h2>
        <Lineup taste={t} />
      </section>
      {own && <Spread who={who} next={cars.slice(0, 3).map(nameOf)} rename={(n) => { setName(n); saveTaste(t.code, n); }} />}
      <p className="tasteagain">{own ? <button className="ghost" onClick={onPlay}>Watch it again</button> : me ? <a className="ghost" href={tasteHash(me.taste.code)}>Back to my taste</a> : <a className="ghost" href={versusHash(who)}>Take my turn</a>}</p>
      <p className="how">How a car looks and feels is our own reading, for the 24 on screen and the {CARS.length} on sale. The drawings are ours too. Prices come from the sources named on each car, and no brand pays to be here.</p>
      {open && <CarSheet key={open.id} car={open} result={null} mine={null} onClose={() => setOpen(null)} />}
    </main>
  );
}

export function DuoPage({ a, b }: { a: Who; b: Who }) {
  const mine = myTaste()?.taste.code;
  // Whoever is looking goes first, and is called "you".
  const [p, q] = b.taste.code === mine && a.taste.code !== mine ? [b, a] : [a, b];
  const you = p.taste.code === mine;
  const n0 = you ? "You" : p.name || "The first one", n1 = q.name || (you ? "Your friend" : "The other one");
  const d: Duo = useMemo(() => duo(p.taste, q.taste), [p, q]);
  const [limits, setLimits] = useState<Limits>({ budget: 55000, seats: 1 });
  const cars = useMemo(() => shared(p.taste, q.taste, limits), [p, q, limits]);
  const clash = useMemo(() => [[p, q, n0, n1], [q, p, n1, n0]].map(([x, y, xn, yn]) => {
    const tx = (x as Who).taste, ty = (y as Who).taste;
    const car = showing(tx, limits, 25).sort((m, n) => placeOf(n, ty) - placeOf(m, ty) - 3 * (placeOf(n, tx) - placeOf(m, tx)))[0];
    return car && { car, fan: xn as string, foe: yn as string, up: placeOf(car, tx), down: placeOf(car, ty) };
  }).filter((x) => x && x.down > CARS.length / 2), [p, q, n0, n1, limits]);
  const [open, setOpen] = useState<Car | null>(null), [said, setSaid] = useState("");
  useEffect(() => track("duo_open"), []);
  const copy = async () => {
    const url = featureUrl("double-feature", duoHash(p, q));
    track("taste_share", { how: "duo" });
    try { await navigator.clipboard.writeText(`We agreed on ${d.same} of ${d.both} cars. Apparently we are a ${d.title.toLowerCase()}. ${url}`); setSaid("Copied. Good luck."); } catch { setSaid(url); }
  };
  const lower = (s: string) => (s === "You" ? "you" : s.startsWith("Your") || s.startsWith("The ") ? s[0].toLowerCase() + s.slice(1) : s);
  return (
    <main className="taste duo">
      <section className="premiere double">
        <Poster who={{ ...p, name: you ? p.name || "You" : p.name }} />
        <div>
          <p className="kicker">Tonight's double feature</p>
          <h1>{d.same === d.both ? "You agreed on every car" : `${you ? "You two" : "They"} agreed on ${d.same} of ${d.both} cars`}</h1>
          <p className="saying"><strong>{d.title}.</strong> {you ? d.say : d.say.replace("You should", "They should").replace("You may", "They may")}</p>
          <button className="yellow" onClick={copy}>Copy this to send</button>
          <p role="status" className="said">{said}</p>
        </div>
        <Poster who={q} />
      </section>
      <section className="newcars">
        <h2>New cars you would both like</h2>
        <p>Ranked by whoever likes each one less, so nobody gets dragged along.</p>
        <LimitRow l={limits} set={setLimits} />
        <ul className="newgrid">{cars.map((c) => (
          <NewCar key={c.id} car={c} onOpen={setOpen}><p>Number {placeOf(c, p.taste)} of {CARS.length} for {lower(n0)}, number {placeOf(c, q.taste)} for {lower(n1)}.</p></NewCar>))}</ul>
        {!cars.length && <p>No new car fits that. Try a higher price.</p>}
        {cars.length > 1 && <div className="row"><a className="yellow" href={compareHash(cars.map((c) => c.id))}>Compare these side by side</a></div>}
        {clash.length > 0 && <div className="talkfirst"><h3>Talk before you buy</h3><ul>{clash.map((x) => x && (
          <li key={x.fan}><strong>{nameOf(x.car)}.</strong> Number {x.up} for {lower(x.fan)}, number {x.down} for {lower(x.foe)}.</li>))}</ul></div>}
      </section>
      <section className="inside">
        <div><h2>Where your tastes meet</h2><p>Closest together at the top, furthest apart at the bottom.</p>
          <p className="who2"><span><b className="p0" />{n0}</span><span><b className="p1" />{n1}</span></p></div>
        <Dials people={[{ taste: p.taste, name: n0 }, { taste: q.taste, name: n1 }]} />
      </section>
      <section className="reelback">
        <h2>{d.wanted.length ? `You both wanted ${d.wanted.length === 1 ? "this one" : "these"}` : "There was not one car you both wanted"}</h2>
        {d.wanted.length > 0 && <ul className="strip2">{d.wanted.map((c) => <li key={c.id}><SideCar car={c} /><p>{c.year} {c.short}</p></li>)}</ul>}
        {d.fights.length > 0 && <><h2 className="fight">You would fight over</h2>
          <ul className="strip2">{d.fights.slice(0, 6).map((f) => <li key={f.car.id}><SideCar car={f.car} /><p>{f.car.year} {f.car.short}<small>{f.fan ? n1 : n0} wanted it. {f.fan ? n0 : n1} passed.</small></p></li>)}</ul></>}
      </section>
      <p className="tasteagain">{you ? <a className="ghost" href={tasteHash(p.taste.code)}>Back to my taste</a> : <a className="ghost" href="#drive-in">Find my own taste</a>}</p>
      <p className="how">How a car looks and feels is our own reading. Use this to start a conversation, and the <a href="#find">plain questions</a> to finish it.</p>
      {open && <CarSheet key={open.id} car={open} result={null} mine={null} onClose={() => setOpen(null)} />}
    </main>
  );
}
