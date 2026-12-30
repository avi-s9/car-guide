import { memo } from "react";
import { CARS, CLASS_NAME, CLASS_ORDER, money, nameOf, sticker, withDelivery, type Car } from "../lib/cars";
import type { Ranked } from "../lib/match";
import { CarShape, paintOf } from "./CarShape";

const ROWS = CLASS_ORDER.map((cls) => ({
  cls,
  cars: CARS.filter((c) => c.cls === cls).sort((a, b) => withDelivery(a) - withDelivery(b)),
}));

interface Props {
  ranked?: Map<string, Ranked>;
  /** Short roof marks for the cars we picked. */
  marks?: Map<string, string>;
  onOpen: (c: Car) => void;
}

export const Lot = memo(function Lot({ ranked, marks, onOpen }: Props) {
  return (
    <div className="lot">
      {ROWS.map(({ cls, cars }) => {
        const inn = ranked ? cars.filter((c) => !ranked.get(c.id)!.out.length).length : cars.length;
        return (
          <section key={cls} aria-label={CLASS_NAME[cls]}>
            <h3>{CLASS_NAME[cls]} <small>{ranked ? `${inn} of ${cars.length} lit` : cars.length}</small></h3>
            <div className="stalls">
              {cars.map((c) => {
                const out = ranked?.get(c.id)?.out;
                const mark = marks?.get(c.id);
                const label = `${nameOf(c)}, from ${money(sticker(c))}`;
                return (
                  <button key={c.id} title={label} onClick={() => onOpen(c)}
                    aria-label={label + (out?.length ? `. Out: ${out[0]}` : mark ? ". One of your picks" : "")}
                    className={"stall" + (out?.length ? " dark" : "") + (mark ? " pick" : "")}>
                    <CarShape cls={c.cls} paint={paintOf(c.powers[0])} lit={!!ranked && !out?.length} />
                    {mark && <b>{mark}</b>}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
      <p className="lot-key">
        In each row, cheapest on the left.
        <span><i style={{ background: paintOf("g") }} />Gas</span>
        <span><i style={{ background: paintOf("h") }} />Hybrid</span>
        <span><i style={{ background: paintOf("e") }} />Electric</span>
      </p>
    </div>
  );
});
