import type { Need, Trait } from "./match.ts";

export interface Option {
  text: string;
  /** How much this answer says about you, per trait. */
  add?: Partial<Record<Trait, number>>;
  /** Practical limits this answer sets. */
  need?: Partial<Need>;
}
export interface Question {
  id: string;
  ask: string;
  note?: string;
  options: Option[];
}

export const QUESTIONS: Question[] = [
  {
    id: "saturday",
    ask: "Pick a Saturday.",
    options: [
      { text: "Costco. Then, somehow, Costco again.", add: { space: 3, thrift: 2 } },
      { text: "Somewhere my phone says “No Service”", add: { rugged: 4, space: 1 } },
      { text: "Brunch, and I would like to be seen arriving", add: { lux: 3, quirk: 1 } },
      { text: "The long way home, windows down", add: { sport: 4 } },
      { text: "The car stays parked and so do I", add: { compact: 2, thrift: 2, green: 1 } },
    ],
  },
  {
    id: "backseat",
    ask: "What is on your back seat right now?",
    options: [
      { text: "Crumbs of unknown origin", add: { space: 3 } },
      { text: "A dog, or proof of one", add: { rugged: 2, space: 2 } },
      { text: "A gym bag from 2023", add: { sport: 1, thrift: 1, compact: 1 } },
      { text: "Lumber, tools, somebody’s couch", add: { haul: 5, rugged: 1 } },
      { text: "Nothing. Nobody touches the back seat.", add: { lux: 3, sport: 1 } },
    ],
  },
  {
    id: "people",
    ask: "How many people need to fit on a normal week?",
    note: "This one is serious. You will never be shown a car that leaves someone behind.",
    options: [
      { text: "Just me, maybe a plus-one", need: { seats: 2 }, add: { compact: 1, sport: 1 } },
      { text: "Three to five of us", need: { seats: 5 } },
      { text: "Six or seven, send help", need: { seats: 7 }, add: { space: 3 } },
      { text: "Eight. I am the bus.", need: { seats: 8 }, add: { space: 4 } },
    ],
  },
  {
    id: "cutoff",
    ask: "Someone cuts you off. You…",
    options: [
      { text: "Didn’t notice, great podcast", add: { lux: 1, thrift: 1, green: 1 } },
      { text: "Notice the gap. Take the gap.", add: { sport: 4 } },
      { text: "Let it go. My car is bigger.", add: { rugged: 2, haul: 2 } },
      { text: "Narrate it to the whole car", add: { space: 2, quirk: 1 } },
    ],
  },
  {
    id: "sleeps",
    ask: "Where will it sleep?",
    options: [
      { text: "On the street, wherever fate allows", add: { compact: 4 }, need: { plug: false } },
      { text: "Garage or driveway, with an outlet", need: { plug: true }, add: { green: 2 } },
      { text: "Garage or driveway, no outlet", need: { plug: false } },
      { text: "A shared lot I have feelings about", add: { compact: 2 }, need: { plug: false } },
    ],
  },
  {
    id: "stations",
    ask: "How do you feel about gas stations?",
    options: [
      { text: "I would like to never see one again", add: { green: 6 }, need: { fuel: "electric" } },
      { text: "Fewer visits, please", add: { green: 2, thrift: 2 }, need: { fuel: "hybrid" } },
      { text: "The snacks are a core value", add: { sport: 1 }, need: { fuel: "gas" } },
      { text: "No feelings. Surprise me.", need: { fuel: "any" } },
    ],
  },
  {
    id: "snow",
    ask: "It snowed eight inches overnight.",
    options: [
      { text: "What is snow?" },
      { text: "I wait for the plow, like a citizen", need: { awd: "nice" } },
      { text: "I have to get to work anyway", need: { awd: "must" } },
      { text: "I am outside pulling strangers from ditches", add: { rugged: 4, haul: 1 }, need: { awd: "must" } },
    ],
  },
  {
    id: "stranger",
    ask: "A stranger looks at your car. You want them to say…",
    options: [
      { text: "“Whoa.”", add: { sport: 2, lux: 2 } },
      { text: "“What IS that?”", add: { quirk: 5 } },
      { text: "“Smart buy.”", add: { thrift: 4 } },
      { text: "“Nice.” (quietly, to themselves)", add: { lux: 4 } },
      { text: "Nothing. Invisibility is the dream.", add: { thrift: 2, compact: 1 } },
    ],
  },
  {
    id: "budget",
    ask: "At what price do you close the tab?",
    note: "New, starting price with delivery where we know it. Before tax.",
    options: [
      { text: "Over $30,000", need: { budget: 30000 }, add: { thrift: 2 } },
      { text: "Over $40,000", need: { budget: 40000 }, add: { thrift: 1 } },
      { text: "Over $55,000", need: { budget: 55000 } },
      { text: "Over $80,000", need: { budget: 80000 }, add: { lux: 1 } },
      { text: "I have never closed a tab", need: { budget: Infinity }, add: { lux: 2 } },
    ],
  },
];

/** Answers travel in links as one digit per question, "-" for unanswered. */
export type Answers = (number | null)[];
export const encodeAnswers = (a: Answers) => QUESTIONS.map((_, i) => (a[i] == null ? "-" : String(a[i]))).join("");
export const decodeAnswers = (s: string): Answers | null => {
  if (s.length !== QUESTIONS.length) return null;
  const out = [...s].map((ch, i) => (/\d/.test(ch) && +ch < QUESTIONS[i].options.length ? +ch : null));
  return out.every((v) => v != null) ? out : null;
};
