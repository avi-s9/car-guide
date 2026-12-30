import { useEffect, useState } from "react";
import { PLATES } from "../lib/plates";
import { PlateArt } from "./PlateArt";

/** The way in to the fun quiz: a roadside-attraction sign with chasing bulbs and a plate that keeps changing. */
export function FunSign({ onPlay }: { onPlay: () => void }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % PLATES.length), 2400);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="funsign">
      <div className="funsign-in">
        <h2>Which car are&nbsp;you?</h2>
        <div className="funplate" key={i} aria-hidden="true"><PlateArt plate={PLATES[i]} /></div>
        <p>The silly quiz. Win a license plate and meet the car you should never own.</p>
        <button onClick={onPlay}>Take the fun quiz</button>
      </div>
    </div>
  );
}
