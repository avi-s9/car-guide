import type { Plate } from "../lib/plates";

export function PlateArt({ plate }: { plate: Plate }) {
  return (
    <div className="plate" role="img" aria-label={`License plate reading ${plate.tag}`}>
      <span className="plate-top">Blind Spot</span>
      <b>{plate.tag}</b>
      <span className="plate-foot">Which car are you?</span>
      <i /><i />
    </div>
  );
}
