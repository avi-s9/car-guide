import { PART_NAME, yearOf, type Lead, type Part, type UsedCar } from "./used.ts";

/** What to ask the seller, and a walk around the car with a phone. Ordinary checks anyone can do, put in an order that suits this car. */

export const CHECK_SOURCES = [
  { name: "FTC, buying a used car", url: "https://consumer.ftc.gov/buying-used-car-dealer" },
  { name: "US Department of Justice, NMVTIS buying tips", url: "https://vehiclehistory.bja.ojp.gov/nmvtis_buyingtips" },
  { name: "Cars.com, what an inspection should include", url: "https://www.cars.com/articles/what-should-a-used-car-inspection-include-455918" },
  { name: "Edmunds, what to look for", url: "https://edmunds.com/car-buying/what-to-look-for-when-buying-a-used-car.html" },
  { name: "Edmunds, tire date codes", url: "https://www.edmunds.com/car-maintenance/tire-date-code.html" },
  { name: "Nevada DMV, flood-damaged vehicles", url: "https://dmv.nv.gov/floodvehicles.htm" },
  { name: "Kelley Blue Book, battery warranties", url: "https://www.kbb.com/car-advice/hybrid-ev-battery-warranty" },
];
export const VIN_RECALLS = "https://www.nhtsa.gov/recalls";
export const NMVTIS = "https://vehiclehistory.bja.ojp.gov/nmvtis_vehiclehistory";
export const NICB = "https://www.nicb.org/vincheck";

/* ---------- Questions ---------- */

/** One question for each kind of trouble this car is known for. */
const ASK: Partial<Record<Part, string>> = {
  engine: "Has the engine ever been repaired, or does it use oil between changes?",
  transmission: "Has the transmission ever been serviced, repaired or replaced? Does it ever slip, shudder or hesitate?",
  electrical: "Any warning lights, dead batteries or electrical glitches, even ones that went away?",
  steering: "Does the steering ever feel stiff or sticky, or pull to one side? Any work done on it?",
  brakes: "When were the brakes last done, and has the pedal ever felt soft or the car been slow to stop?",
  speed: "Has it ever surged, hesitated or lost power while driving?",
  suspension: "Any clunks over bumps, or suspension work done?",
  body: "Any rust repairs, and has it ever been in an accident, even a small one?",
  glass: "Has the windshield or sunroof ever cracked, leaked or been replaced?",
  fuel: "Any fuel smells, or work on the fuel system?",
  lights: "Have any of the lights failed or been replaced?",
  tires: "How old are the tires, and has it ever lost pressure or a wheel been repaired?",
  airbags: "Has the airbag light ever come on, and was any airbag recall done?",
  camera: "Does the backup camera always come on?",
  autobrake: "Has it ever braked by itself for no reason?",
  doors: "Do all the doors, locks and the tailgate work every time?",
  stability: "Has the traction or stability light ever come on?",
  seats: "Do the seats, heaters and adjustments all work?",
  belts: "Do all the seat belts latch and pull back properly?",
  lane: "Has the lane assist ever tugged the wheel when it should not?",
};
export const PARTS_ASKED = 3;
export function questions(c: UsedCar, l: Lead, recalls: number | null): string[] {
  const y = yearOf(c, l.year);
  return [
    "Could you send me the VIN, so I can look up its history and recalls?",
    "How long have you had it, and why are you selling?",
    "Is the title in your name, clean, and with no loan on it?",
    ...(y?.p ?? []).slice(0, PARTS_ASKED).flatMap(([p]) => ASK[p] ?? []),
    ...(recalls ? [`This model year has ${recalls === 1 ? "a recall" : `${recalls} recalls`} on record. Do you have paperwork showing the ones for this car were done?`] : []),
    "Do you have service records?",
    ...(l.miles != null && l.miles >= 80000 ? ["Which of the big scheduled services has it had, such as a timing belt, spark plugs and fluids?"] : []),
    "Are you happy for me to have my own mechanic look at it before I buy?",
  ];
}
export const message = (c: UsedCar, l: Lead, qs: string[]) => `Hi, is the ${l.year} ${c.name} still available? A few questions before I come and see it:\n\n${qs.map((q, i) => `${i + 1}. ${q}`).join("\n")}\n\nThanks!`;

/* ---------- The walk-around ---------- */

export type Found = "ok" | "unsure" | "bad";
export interface Step {
  id: string;
  where: string;
  title: string;
  /** What to do. */
  how: string;
  /** What should worry you. */
  flag: string;
  /** What to photograph, when a picture would help a mechanic or settle an argument later. */
  snap?: string;
  /** Trouble this check can show. */
  parts: Part[];
  /** A problem here is a reason to leave, not to haggle. */
  walk?: string;
}
export const STEPS: Step[] = [
  { id: "vin", where: "Paperwork", title: "Match the VIN in three places", how: "Read the 17-character number at the bottom of the windshield on the driver's side, on the driver's door jamb, and on the title. Check the seller's ID against the name on the title.", flag: "Any number that differs, a scratched plate, or a title in someone else's name.", snap: "The VIN plate and the title", parts: [], walk: "The VIN or the name on the title does not match." },
  { id: "title", where: "Paperwork", title: "Read the title and the records", how: "Look for the words salvage, rebuilt, flood or lemon. Then check that the miles in the service records only ever go up, and end near what the dash says.", flag: "A branded title, or miles that go backwards.", snap: "Service records, and the odometer", parts: [], walk: "The title is branded, or the miles do not add up." },
  { id: "cold", where: "Engine", title: "Start it from cold", how: "Ask them not to warm it up before you come, and touch the hood first to be sure. Then start it and listen from outside, with someone watching the exhaust.", flag: "Knocking, rattling or a rough idle. Blue or black smoke, or white smoke that does not clear once it is warm.", snap: "A video of the start, with sound", parts: ["engine", "fuel"] },
  { id: "dash", where: "Inside", title: "Watch the warning lights", how: "Turn the key to on before starting. The lights should come on together, then all go out once the engine runs.", flag: "A light that stays on, or an airbag or engine light that never comes on at all. Someone may have disabled it.", snap: "The dash with the engine running", parts: ["electrical", "airbags", "stability", "engine"] },
  { id: "fluids", where: "Engine", title: "Look at the oil and coolant", how: "With the engine cold and off, pull the dipstick and look under the oil cap. Look at the coolant in its see-through tank. Never open a hot one.", flag: "Grit or grey foam in the oil, a strong fuel smell on the dipstick, or rusty or milky coolant.", snap: "The dipstick and the coolant tank", parts: ["engine", "fuel"] },
  { id: "panels", where: "Outside", title: "Look down the sides in daylight", how: "Crouch at each corner and look along the doors. Compare the gaps between panels, and the color of one panel with the next.", flag: "Uneven gaps, ripples, or paint that does not quite match. It has been hit and fixed.", snap: "Each side, from the corners", parts: ["body"] },
  { id: "rust", where: "Outside", title: "Look underneath", how: "Kneel and shine your phone's light along the frame, the suspension arms and the exhaust. Look at the ground where it has been parked.", flag: "Flaking metal or holes in the frame, fresh black paint underneath, or drips.", snap: "The frame on both sides, and any drips", parts: ["body", "suspension", "transmission", "fuel"] },
  { id: "tires", where: "Outside", title: "Read the tires", how: "Find the code starting with DOT. Its last four digits are the week and year it was made. Compare the wear across each tire, and the brands.", flag: "Tires older than six years, or worn on one edge, which can mean bad alignment or a bent part.", snap: "The tread and date code on each tire", parts: ["tires", "suspension", "steering"] },
  { id: "glass", where: "Outside", title: "Check every window and light", how: "Look for chips in the windshield and damp around the sunroof. Run the wipers. Walk round with the headlights, brake lights and signals on.", flag: "Cracks, stains on the roof lining, or water inside a light.", snap: "Any chips, cracks or stains", parts: ["glass", "lights"] },
  { id: "flood", where: "Inside", title: "Smell for water", how: "Close the doors and breathe in. Then press the carpets, lift the trunk floor, and look for rust on the screws under the seats.", flag: "A musty smell or heavy air freshener, damp carpet, silt, or rusty seat screws. It may have been in a flood.", snap: "Under the trunk floor and the seat rails", parts: ["electrical"], walk: "It may have been in a flood. Water damage keeps causing new faults for years." },
  { id: "switches", where: "Inside", title: "Press everything", how: "Windows, locks, mirrors, every door, seat heaters, screen, backup camera, heat and cold air. Pair your phone.", flag: "Anything the seller says just needs a fuse. If it were that easy they would have done it.", parts: ["electrical", "camera", "doors", "seats"] },
  { id: "belts", where: "Inside", title: "Tug every seat belt", how: "Pull each one out fast so it locks, latch it, then let it go. Try the seat adjusters at the same time.", flag: "A belt that does not lock, latch or roll back up, or that is newer than the rest.", parts: ["belts", "seats", "airbags"] },
  { id: "turn", where: "Drive", title: "Turn the wheel all the way", how: "In an empty parking lot, drive slow full circles each way with the window down. Then hold a straight line with a light grip.", flag: "Clicking, groaning, a wheel that sticks or feels heavy, or a car that drifts to one side.", parts: ["steering", "suspension", "lane"] },
  { id: "gears", where: "Drive", title: "Feel it change gear", how: "With the radio off, pull away gently, then firmly. Go up a hill, and try reverse. Join a highway if you can.", flag: "A shudder, a flare of revs, a thump, or a pause before it goes.", parts: ["transmission", "speed", "engine"] },
  { id: "stop", where: "Drive", title: "Brake hard, once", how: "On an empty road with nobody behind you, brake firmly from about 35 mph with both hands on the wheel.", flag: "Pulling to one side, a shaking pedal, grinding, or a pedal that sinks.", parts: ["brakes", "stability"] },
  { id: "warm", where: "Drive", title: "Check it again hot", how: "After 20 minutes, park and leave it running. Watch the temperature gauge, lift the hood and look for leaks. Turn it off and start it again.", flag: "A climbing gauge, new drips, burning smells, or trouble restarting.", snap: "The dash, and the ground under the engine", parts: ["engine", "transmission", "fuel", "electrical"] },
];
const ORDER = ["Paperwork", "Engine", "Outside", "Inside", "Drive"];

export interface Planned extends Step { /** Why this check matters more on this car. */ why: string | null }
/** Every check, in the order you would walk it. The ones this car is known for say so. */
export function plan(c: UsedCar, year: number): Planned[] {
  const known = (yearOf(c, year)?.p ?? []).slice(0, PARTS_ASKED);
  return ORDER.flatMap((w) => STEPS.filter((s) => s.where === w)).map((s) => {
    const hit = known.find(([p]) => s.parts.includes(p));
    return { ...s, why: hit ? `${hit[1]}% of complaints about this year mention ${PART_NAME[hit[0]]}.` : null };
  });
}

export type Answers = Record<string, { found?: Found; note?: string }>;
export interface Report { walk: string[]; bad: Planned[]; unsure: Planned[]; skipped: Planned[]; ok: number; head: string; more: string }
export function report(steps: Planned[], a: Answers): Report {
  const by = (f?: Found) => steps.filter((s) => a[s.id]?.found === f);
  const bad = by("bad"), unsure = by("unsure"), skipped = by(undefined), walk = bad.flatMap((s) => s.walk ?? []);
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  const end = "A mechanic can see things you cannot, so have one look before you pay. It usually costs $100 to $200.";
  const r = { walk, bad, unsure, skipped, ok: by("ok").length };
  if (walk.length) return { ...r, head: "Walk away from this one", more: "Some things are not worth haggling over. There is another one for sale." };
  if (bad.length) return { ...r, head: `${n(bad.length, "problem", "problems")} to price in or walk from`, more: `Show this list to a mechanic, get a repair quote, and take it off the price. ${end}` };
  if (unsure.length) return { ...r, head: `Nothing bad, ${n(unsure.length, "thing", "things")} to settle`, more: end };
  if (skipped.length > steps.length / 2) return { ...r, head: "Too early to say", more: `You have done ${steps.length - skipped.length} of ${steps.length} checks.` };
  return { ...r, head: "You found nothing wrong", more: `That is a good sign, not a clean bill of health. ${end}` };
}
export function reportText(c: UsedCar, l: Lead, r: Report, a: Answers): string {
  const line = (s: Planned) => `- ${s.title}${a[s.id]?.note ? `: ${a[s.id].note}` : ""}`;
  return [`${l.year} ${c.name}${l.miles != null ? `, ${l.miles.toLocaleString("en-US")} miles` : ""}`, r.head, "",
    ...(r.bad.length ? ["Found a problem:", ...r.bad.map(line), ""] : []), ...(r.unsure.length ? ["Not sure:", ...r.unsure.map(line), ""] : []), ...(r.skipped.length ? ["Not checked:", ...r.skipped.map(line), ""] : []),
    `${r.ok} of ${r.ok + r.bad.length + r.unsure.length + r.skipped.length} checks looked fine.`].join("\n").trim();
}
