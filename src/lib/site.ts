export const SITE = "Blind Spot";
/** Where shared links point. Set VITE_SHARE_BASE when the page is shown inside a frame on another address. */
const BASE: string = import.meta.env.VITE_SHARE_BASE || "";
/** A framed preview cannot save files or open the system share sheet, so those buttons are left out. */
export const FRAMED = !!BASE;

export const resultHash = (answers: string, mine: string | null) => `#r-${answers}${mine ? "-" + mine : ""}`;
export const readHash = (h: string) => {
  const m = h.match(/^#r-(\d+)(?:-([a-z0-9-]+))?$/);
  return m ? { answers: m[1], mine: m[2] ?? null } : null;
};
export function shareUrl(slug: string, hash: string) {
  if (BASE) return BASE + hash;
  // Each plate has its own page so group chats show the right picture. See scripts/build-plates.mjs.
  return `${location.origin}/plate/${slug}/${hash}`;
}

/** A taste opens on its poster's own page, so group chats show the poster. */
export const featureUrl = (slug: string, hash: string) => (BASE ? BASE + hash : `${location.origin}/feature/${slug}/${hash}`);

/** A shortlist link opens the site itself, with the answers after the #. */
export const listUrl = (hash: string) => (BASE || `${location.origin}/`) + hash;

/** A comparison has no page of its own, so its link is just the site and the cars. */
export const compareUrl = (hash: string) => (BASE || location.origin + "/") + hash;

type Event = "finder_start" | "finder_finish" | "list_share" | "quiz_start" | "quiz_finish" | "share" | "map_view" | "car_open" | "refine" | "dealer_click" | "compare_open" | "compare_add" | "life_open" | "life_play" | "life_event" | "life_own" | "life_share" | "used_wall" | "used_open" | "used_check" | "used_inspect" | "used_owners" | "used_ask" | "used_share" | "show_start" | "show_finish" | "taste_share" | "taste_used" | "duo_open";
declare global {
  interface Window { plausible?: (e: string, o?: { props: Record<string, string> }) => void }
}
/** Goes nowhere until an analytics script is added to index.html. Never sends answers or typed text. */
export const track = (e: Event, props?: Record<string, string>) => window.plausible?.(e, props ? { props } : undefined);
