import type { Who } from "../lib/taste";
import { Screen } from "./Screen";

/** Someone's taste as the movie it would be. */
export function Poster({ who }: { who: Who }) {
  const { feature: f, star, wanted } = who.taste;
  const cast = wanted.filter((c) => c !== star).slice(0, 2);
  return (
    <div className="poster" style={{ background: f.ink }} role="img" aria-label={`Movie poster: ${f.title}. ${f.tag} Starring the ${star.year} ${star.name}.`}>
      <p className="poster-top">{who.name ? `${who.name}'s taste in cars` : "A taste in cars"}</p>
      <b>{f.title}</b>
      <Screen car={star} />
      <p className="poster-star"><small>Starring the</small>{star.year} {star.name}</p>
      <p className="poster-tag">{f.tag}</p>
      <p className="poster-foot">{cast.length ? `With the ${cast.map((c) => c.short).join(" and the ")}` : "No other cars were harmed"}</p>
    </div>
  );
}
