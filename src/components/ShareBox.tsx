import { useEffect, useState } from "react";
import { drawCard } from "../lib/card";
import { FRAMED, track } from "../lib/site";
import type { Plate } from "../lib/plates";

export function ShareBox({ plate, picks, url }: { plate: Plate; picks: { label: string; name: string }[]; url: string }) {
  const [img, setImg] = useState("");
  const [said, setSaid] = useState("");
  const key = picks.map((p) => p.name).join();
  useEffect(() => {
    let live = true;
    drawCard(plate, picks).then((c) => live && setImg(c.toDataURL("image/png")));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plate, key]);

  const text = `I got ${plate.tag}. I am ${plate.name}, and my car is the ${picks[0].name}. Which car are you?`;
  const copy = async () => {
    track("share", { how: "copy" });
    try { await navigator.clipboard.writeText(`${text} ${url}`); setSaid("Copied. Go paste it somewhere dangerous."); }
    catch { setSaid(url); }
  };
  const share = async () => {
    track("share", { how: "system" });
    try {
      const blob = await (await fetch(img)).blob();
      const files = [new File([blob], `${plate.slug}.png`, { type: "image/png" })];
      await navigator.share(navigator.canShare?.({ files }) ? { text, url, files } : { text, url });
    } catch (e) { if ((e as Error).name !== "AbortError") copy(); }
  };
  return (
    <section className="share">
      {img ? <img src={img} width="1200" height="1200" alt={`Shareable card: ${text}`} /> : <div className="share-wait" />}
      <div>
        <h2>Make somebody else find out</h2>
        <p>Your link opens your result, with a button for them to get their own. It carries your quiz answers and nothing else about you.</p>
        <div className="row">
          {!FRAMED && "share" in navigator && <button className="yellow" onClick={share}>Share my plate</button>}
          <button className="yellow" onClick={copy}>Copy my link</button>
          {!FRAMED && img && <a className="ghost" href={img} download={`${plate.slug}.png`} onClick={() => track("share", { how: "picture" })}>Save the picture</a>}
        </div>
        <p role="status">{said}</p>
      </div>
    </section>
  );
}
