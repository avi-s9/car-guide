import { money, type Car } from "./cars.ts";
import { traitsOf } from "./match.ts";
import type { Scene } from "./life.ts";

/** Things that happen to people, and what each kind of car makes of them. */
export type EventId = "baby" | "parent" | "dog" | "teen" | "job" | "home" | "city" | "country" | "winter" | "trip" | "camper" | "gas";

/** 2 handles it, 1 copes, 0 struggles. */
export type Level = 0 | 1 | 2;
export interface Judged {
  level: Level;
  /** Plain reason, for the table. */
  why: string;
  /** What the car says about it on the road. */
  says: string;
  /** Dollars a year this adds, or the whole bill for the road trip. */
  extra: number;
}
interface Case { car: Car; mine: boolean; scene: Scene; fuelMile: number; extra: number }
export interface LifeEvent {
  id: EventId;
  /** On the button. */
  chip: string;
  /** Big sign over the road. */
  sign: string;
  /** Reads after "struggles with". */
  noun: string;
  /** Reads after "until". */
  until: string;
  /** What it changes, in plain words. */
  does: string;
  change?: (s: Scene) => Partial<Scene>;
  judge: (c: Case) => Omit<Judged, "extra">;
}

const ev = (c: Car) => c.powers[0] === "e";
const cents = (n: number) => `${Math.round(n * 100)}¢`;
const about = (n: number) => money(Math.round(Math.abs(n) / 10) * 10);
const say = (level: Level, why: string, says: string) => ({ level, why, says });
/** Same car, same joke, but not the same joke for every car. */
const pick = (c: Car, ...lines: string[]) => lines[[...c.id].reduce((h, x) => (h * 31 + x.charCodeAt(0)) % 997, 7) % lines.length];
const full = (c: Car, s: Scene) => (c.seats < s.people ? say(0, `Seats ${c.seats}, and there are ${s.people} of you`, pick(c, "Somebody is taking the bus.", "Draw straws for who stays home.")) : null);

export const EVENTS: LifeEvent[] = [
  {
    id: "baby", chip: "A baby", sign: "A baby arrives", noun: "a baby", until: "the baby arrives",
    does: "One more person, a child seat and a stroller",
    change: (s) => ({ people: s.people + 1 }),
    judge: ({ car, scene }) => {
      const no = full(car, scene);
      if (no) return no;
      if (car.cls === "sport") return say(0, "Coupe back seats and child seats do not get along", pick(car, "My back seat is for jackets.", "You want to put a what in there?"));
      if (car.cls === "truck") return say(1, "The child seat fits, but the stroller rides in the bed", "Stroller goes in the bed. Hope it's dry.");
      const room = traitsOf(car).space;
      if (room < 3) return say(1, "It fits if you pack light", pick(car, "Stroller or groceries. Pick one.", "Everyone breathe in."));
      if (room < 4) return say(2, "Room for the child seat and a stroller", pick(car, "Stroller's in. Just don't ask for more.", "I trained for this. Mostly."));
      return say(2, "Plenty of room for the child seat, stroller and bags", pick(car, "Bring triplets. I dare you.", "Is that all you're packing?"));
    },
  },
  {
    id: "parent", chip: "A parent moves in", sign: "A parent moves in", noun: "a parent moving in", until: "your parent moves in",
    does: "One more person, with knees to think about",
    change: (s) => ({ people: s.people + 1 }),
    judge: ({ car, scene }) => {
      const no = full(car, scene);
      if (no) return no;
      if (car.cls === "sport") return say(0, "Low, and the back seat is a climb", pick(car, "Mom will need a rope.", "Getting out is a two-person job."));
      if (car.cls === "small" || car.cls === "sedan") return say(1, "It sits low, so getting in and out takes effort", pick(car, "Mind your head. And your knees.", "Down we go. Now, up again."));
      if (car.cls === "truck") return say(1, "It is a step up to get in", "It's only a small ladder.");
      return say(2, "Easy to get in and out of", pick(car, "Door's open, dear.", "Right this way. Watch your purse."));
    },
  },
  {
    id: "dog", chip: "A big dog", sign: "You adopt a big dog", noun: "a big dog", until: "you get the dog",
    does: "80 pounds of friend, and its hair",
    judge: ({ car, scene }) => {
      const room = traitsOf(car).space;
      if (car.cls === "sport") return say(0, "Nowhere to put a big dog", pick(car, "He's driving, then.", "Have you considered a hamster?"));
      if (car.cls === "small") return say(1, "The dog gets the whole back seat", "He rides. You two can walk.");
      if (car.cls === "sedan") return say(1, "Back seat only, with no open cargo area", "There goes my nice back seat.");
      if (car.cls === "truck") return say(1, "The back seat is his now, because the bed is not safe for him", "He wants shotgun. He always does.");
      if (room >= 4 || scene.people <= 4) return say(2, "He gets the cargo area to himself", pick(car, "Best day of my life.", "Who's a good passenger?"));
      return say(1, "Fine, until the cargo area is also full of bags", "Dog or luggage. Your call.");
    },
  },
  {
    id: "teen", chip: "A teen starts driving", sign: "Your teen gets a license", noun: "a teen driver", until: "your teen starts driving",
    does: "Insurance nearly doubles (up 90%)",
    change: () => ({ teen: true }),
    judge: ({ car, mine, extra }) => {
      const more = `Insurance goes up about ${about(extra)} a year`;
      if (car.sport >= 4) return say(0, `Quick car, new driver. ${more}`, pick(car, "What's the worst that could happen?", "He asked where the launch button is."));
      if (car.stars === 5) return say(2, `5 of 5 crash-test stars. ${more}`, pick(car, "Five stars. Just please don't check.", "Seat belt on. Both hands. Good."));
      if (car.stars) return say(1, `${car.stars} of 5 crash-test stars. ${more}`, "Slow down. No, slower.");
      return say(1, `${mine ? "Look up its crash rating" : "No overall NHTSA rating"}. ${more}`, mine ? "What's one more scratch?" : "Let's start in an empty parking lot.");
    },
  },
  {
    id: "job", chip: "A longer commute", sign: "New job, longer commute", noun: "the longer commute", until: "the new job",
    does: "8,000 more miles a year",
    change: (s) => ({ miles: s.miles + 8000 }),
    judge: ({ car, fuelMile, extra }) => {
      const why = `About ${cents(fuelMile)} a mile in fuel, so ${about(extra)} more a year with upkeep`;
      return fuelMile <= 0.1 ? say(2, why, ev(car) ? "I had electrons for breakfast." : pick(car, "I barely noticed.", "Same tank as Tuesday.")) : say(1, why, pick(car, "We should talk about the gas card.", "See you at the pump. Again."));
    },
  },
  {
    id: "home", chip: "Work from home", sign: "You work from home now", noun: "working from home", until: "you work from home",
    does: "7,000 fewer miles a year",
    change: (s) => ({ miles: Math.max(3000, s.miles - 7000) }),
    judge: ({ car, extra }) => (car.price > 50000
      ? say(1, `Saves about ${about(extra)} a year, but it keeps losing value parked`, "I'm very expensive driveway art.")
      : say(2, `Saves about ${about(extra)} a year`, pick(car, "Nap time.", "I'll be here if you need milk."))),
  },
  {
    id: "city", chip: "Move to the city", sign: "You move to the city", noun: "city life", until: "you move to the city",
    does: "Tight parking, and no plug at home",
    change: () => ({ place: "city", plug: false }),
    judge: ({ car }) => {
      const big = traitsOf(car).compact <= 1;
      if (ev(car)) return say(big ? 0 : 1, `${big ? "A lot of car to park, and " : ""}${big ? "every" : "Every"} charge is a public one, at about 54¢ per kWh`, "So where do I plug in?");
      if (car.cls === "truck") return say(0, "The most car to park on a city street", pick(car, "I'll take both spaces, thanks.", "I'm longer than your apartment."));
      if (big) return say(1, "A lot of car to park", pick(car, "Circling the block. Lap nine.", "That's a spot. For someone."));
      return say(2, "Small enough to park on the street", pick(car, "I can fit in that. Watch.", "Parked. First try."));
    },
  },
  {
    id: "country", chip: "Move to the country", sign: "You move to the country", noun: "country roads", until: "you move to the country",
    does: "5,000 more miles a year, some of it gravel",
    change: (s) => ({ place: "country", miles: s.miles + 5000 }),
    judge: ({ car, extra }) => {
      const more = `${about(extra)} more a year in miles`;
      if (car.cls === "sport" && car.rugged < 3) return say(0, `Low and stiff on gravel, and ${more}`, pick(car, "That pothole had a name.", "Was that my bumper?"));
      if (car.rugged >= 3) return say(2, `Built with rough roads in mind. ${more[0].toUpperCase()}${more.slice(1)}`, pick(car, "Finally. Dirt.", "Is there a longer way home?"));
      if (car.drive === "a") return say(2, `All-wheel drive helps on gravel. ${more[0].toUpperCase()}${more.slice(1)}`, "A little mud. I can do mud.");
      return say(1, `Fine on gravel, unhappy in mud. ${more[0].toUpperCase()}${more.slice(1)}`, pick(car, "We're washing me after this.", "I was told there'd be pavement."));
    },
  },
  {
    id: "winter", chip: "Snowy winters", sign: "Real winters start", noun: "real winters", until: "the snowy winters start",
    does: "Four cold months a year, which burn more fuel",
    change: () => ({ cold: true }),
    judge: ({ car, mine, extra }) => {
      const more = `Cold adds about ${about(extra)} a year in fuel`;
      const range = ev(car) ? (car.range ? `, and even the longest-range version drops to about ${Math.round((car.range * 0.61) / 10) * 10} miles in deep cold` : ", and range falls by over a third in deep cold") : "";
      if (car.drive === "a") return say(ev(car) ? 1 : 2, `All-wheel drive comes standard. ${more}${range}`, ev(car) ? "Grip, yes. Battery, less so." : pick(car, "Snow day? Not for you.", "This is my whole personality."));
      if (car.cls === "sport") return say(0, `Low, with two-wheel drive${mine ? "" : " as priced"}. ${more}${range}`, "I'll see you in April.");
      if (car.drive === "o") return say(1, `Order it with all-wheel drive, which costs extra. ${more}${range}`, pick(car, "You did tick the snow box, right?", "Ask me about all-wheel drive."));
      return say(1, `Two-wheel drive only, so plan on winter tires. ${more}${range}`, pick(car, "Wheeeee. Sorry.", "Winter tires. Please. Now."));
    },
  },
  {
    id: "trip", chip: "A huge road trip", sign: "The big road trip", noun: "the big road trip", until: "the big road trip",
    does: "3,000 miles in one go",
    judge: ({ car, scene, extra }) => {
      const no = full(car, scene);
      if (no) return no;
      const bill = `About ${about(extra)} in fuel and wear`;
      if (scene.people >= 4 && traitsOf(car).space <= 2) return say(0, `${bill}, with ${scene.people} people and their bags in a small space`, pick(car, "He's touching me. They all are.", "Whose elbow is that?"));
      if (ev(car)) return say(1, `${bill}. ${car.range ? `At best, a charging stop about every ${Math.round((car.range * 0.7) / 10) * 10} miles` : "Plan it around charging stops"}`, "Next charger: also a gift shop.");
      if (car.lux >= 3) return say(2, `${bill}, and comfortable enough to enjoy`, pick(car, "Wake me in Nevada.", "Snacks are in the good cupholder."));
      if (car.lux <= 1) return say(1, `${bill}. Basic inside, which you notice by hour six`, pick(car, "My seat is a suggestion.", "Are we there yet? Asking for me."));
      return say(2, bill, pick(car, "Playlist up. Windows down.", "I've got one good trip in me. This one."));
    },
  },
  {
    id: "camper", chip: "Buy a camper", sign: "You buy a camper", noun: "towing a camper", until: "you buy the camper",
    does: "Now something has to pull it",
    judge: ({ car }) => {
      if (car.cls === "truck") return ev(car) ? say(1, "Strong enough, but towing eats a lot of range. Check the tow rating", "I can pull it. Just not far.") : say(2, "The right tool. Check the tow rating against the camper", pick(car, "What camper? Oh, that.", "Finally, some work."));
      if (car.cls === "suv3" || (car.cls === "msuv" && car.rugged >= 2) || car.rugged >= 4) return say(1, "Some versions can. Check the tow rating first", pick(car, "A small one. A small one!", "Let me read my manual first."));
      return say(0, "Not built to pull a camper", pick(car, "I have a tent you can borrow.", "That thing weighs more than me."));
    },
  },
  {
    id: "gas", chip: "Gas prices jump", sign: "Gas jumps $1.50 a gallon", noun: "pricier gas", until: "gas prices jump",
    does: "$1.50 more a gallon from then on",
    change: (s) => ({ gas: s.gas + 1.5 }),
    judge: ({ car, extra }) => {
      if (ev(car)) return say(2, "Does not buy any", pick(car, "Gas? Never heard of it.", "Is something happening?"));
      const why = `Adds about ${about(extra)} a year`;
      return extra <= 750 ? say(2, why, pick(car, "I sip. I don't gulp.", "Ouch. But only a little ouch.")) : say(1, why, pick(car, "I'm going to need your other card.", "Don't look at the sign. Just drive."));
    },
  },
];
export const eventById = new Map(EVENTS.map((e) => [e.id, e]));
