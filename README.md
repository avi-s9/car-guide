# Blind Spot (Car Guide)

Helps people work out which car to buy, by checking what they need against nearly every new car on sale in the US. Nobody should buy a car without knowing what else was out there.

**Which car should you buy?** The straightforward way in, and what the home page leads with. Eight plain questions, all skippable, while the cars that no longer fit switch off. It ends in a shortlist of five, with why each fits, what to check, and how the cars already in mind compare.

**Which car are you?** The fun one, made to be shared.

1. **Quiz.** Ten questions, about two minutes, no account.
2. **Result.** A vanity license plate, your car, a wildcard, and the car you should never own. Made to be shared.
3. **The lot.** About 260 new models seen from above. The ones that fit you have their headlights on, and the dark ones say why not. Three blind spots are good fits outside the best-seller list. Type "bad knees, under $35k" to change it.

4. **Side by side.** Two to four cars at `#compare-<id>,<id>`, with what each costs over five years. People can change miles, gas and power prices, the loan, and what each car will be worth.

5. **Life simulator.** Up to three new cars, plus the one someone owns, driven through three to eight years at `#life`. Twelve events (a baby, snowy winters, a longer commute) change what each car costs and how well it copes. It can say "keep the car you have". Everything in it travels in the link.

## Run it

```bash
npm install
npm run dev      # http://localhost:8080
npm test         # matching, links and text understanding
npm run build    # type check, site, and one preview page per plate
```

## Put it live

Import the repository in Vercel. `vercel.json` holds every setting and no environment variables are needed. Link previews use the project's live domain, so after adding a custom domain, redeploy once. On another host, set `SITE_URL` when building.

## How it fits together

| Where | What |
| --- | --- |
| `data/cars.psv` | One line per car. Edit this, then run `npm run data`. |
| `data/best-sellers.psv` | What counts as "already on everyone's list" |
| `data/complaints.psv` | Owner complaints per car sold. Made by `scripts/import-complaints.mjs`, do not edit by hand |
| `src/lib/finder.ts` | The straightforward questions, the shortlist and its reasons |
| `src/lib/quiz.ts` | The fun quiz: questions, and what each answer means |
| `src/lib/match.ts` | Limits, scoring, wildcard, never-own and blind spots |
| `src/lib/refine.ts` | Turns typed words into limits. Runs in the browser, no AI bill |
| `src/lib/costs.ts` | Five-year ownership costs, their published averages and sources |
| `src/lib/life.ts` | The simulator: month-by-month costs, the car someone owns, links and sources |
| `src/lib/events.ts` | The twelve events, what each changes, and what each kind of car makes of it |
| `src/lib/ending.ts` | Which car the simulator points to, and why |
| `src/lib/scenery.ts` | Draws the road and what is beside it |
| `src/lib/priorities.ts` | What matters to someone, the comparison headline it leads to, and the better-to-worse shading |
| `src/lib/plates.ts` | The twelve personalities |
| `scripts/draw-previews.mjs` | Redraws link-preview pictures after changing a plate |

## Rules worth keeping

- Budget and seats always hold. If nothing fits, the page says what it bent on.
- Every price names its source. Unknown facts say so instead of being guessed.
- Sporty, plush, rugged and unusual scores, seats, drive and the one-liners are our own reading, and labelled that way.
- With no events, the simulator must cost the same as the comparison page. A test holds it to that.
- Money never moves a car.

## Data

Most starting prices are from [CarWhere Research](https://www.carwhere.com/research/studies/cheapest-new-cars) (CC BY 4.0, prices to 13 November 2026). BMW, Mercedes-Benz, Volvo, Tesla, Rivian, Lucid, Maserati and FIAT come from the pages listed in `src/lib/cars.ts`.

Crash ratings are NHTSA overall stars for the exact model year (`data/safety.psv`). `data/economy.psv` holds official mileage and range, and its header explains the columns. Two columns are the best version, for show. The priced-version columns are what running costs use. FuelEconomy.gov has been down since mid-December 2026, so electric cars use the EPA figures on [ENERGY STAR](https://www.energystar.gov/products/ev_chargers/electric-vehicles-and-hybrids/results), and gas cars and hybrids use the [Government of Canada ratings](https://open.canada.ca/data/en/dataset/98f1a129-f628-4ce4-b24d-6f16bf24dd64) (Open Government Licence - Canada), converted from litres per 100 km because their "mpg" column is in imperial gallons. The last column names the exact rated version. Cars without them fall back to an average for their kind, and the page says so.

Owner complaints are from [The Lemon Index](https://lemonindex.com/data/) (CC BY 4.0), which divides complaints filed with NHTSA by cars sold. `scripts/import-complaints.mjs` pools model years 2021 to 2025 into `data/complaints.psv`, and leaves out cars that sold too few to judge. `scripts/complaint-names.json` matches names, and blocks cars that only share a name with an older one, or whose counts another tally of the same NHTSA records ([DriveClue](https://github.com/driveclue-data/open-data)) puts more than 20% apart. Ford F-Series has no yearly score, so it uses model years 2010 to 2022. Complaints are a clue to reliability, not a measure of it: anyone can file, NHTSA does not confirm each one, and some owners file more than others. So the site calls them owner complaints, never a reliability score, and lets them nudge a ranking only when someone asks. Consumer Reports, iSeeCars and Dashboard Light do not allow free reuse of their ratings.

Ownership costs use averages from AAA (fuel, insurance, upkeep, taxes, interest), iSeeCars (lost value) and EIA (gas and electricity prices), all in `src/lib/costs.ts`. CarWhere also publishes depreciation by model, but only its studies marked CC BY may be reused, and that one is not.

Left out on purpose: exotics, cargo vans, brands leaving the US, and models with no published US price.

## Measuring

`track()` in `src/lib/site.ts` reports starts, finishes and shares for each quiz, lot views and dealer clicks to Plausible if its script is on the page. It is off until one is added.

The `supabase/` folder is from the first version. The site no longer uses it.
