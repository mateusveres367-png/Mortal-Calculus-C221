# Waypost: a European backpacking planner

Plans a trip from LAX to Hamburg and onward: route, nights, map, youth hostels, hikes, daily plans, food, transport, budget, packing and documents. Change the trip length and the whole route is worked out again. The assistant can change the plan, and shows a preview you accept or reject.

It covers 101 cities in 33 countries. Hamburg counts as free in the budget; the “Free here” switch on any stop turns that on or off. In Italy the travelers can visit their friend Ricardo, whose PARTY DUNGEON and PRIVATE AIR STRIP are an inside joke (`src/ui/Ricardo.tsx`) that puts a real, locked visit in the plan.

## Open it without installing anything

Download `waypost.html` and double-click it. Everything works except the full Claude assistant: in this mode it understands direct commands such as "Replace Prague with Vienna" or "Extend the trip by 10 days". Your trip is saved in the browser.

## Run it on your computer with the full assistant

You need [Node.js](https://nodejs.org) 22.13 or newer.

```bash
cd backpacking-planner
npm install
npm start
```

Open http://localhost:4173. The trip is saved in `waypost.db` next to the app.

### Turn on the full assistant

The assistant uses the Claude API, which is billed to your own Claude Console account. Sign in once, then restart `npm start`:

```bash
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

Keep keys out of the code. Without a sign-in the app still runs and the assistant falls back to direct commands. If Claude declines a request, the API's own fallback model is tried once. Set `WAYPOST_MODEL` to use another model.

## What is real and what is estimated

| Data | Where it comes from |
|---|---|
| Hostels, bakeries, markets, supermarkets, restaurants | Overture Maps open data, hostels reviewed by hand. Adults-only and party hostels are left out. |
| Climate averages | NOAA station records, 2005–2024 |
| Map | Natural Earth and Overture (built in), OpenStreetMap and satellite tiles when online |
| Forecast, exchange rate, more hostels, opening hours, photos | Live from Open-Meteo, the European Central Bank via Frankfurter, OpenStreetMap and Wikipedia when run on your computer. No keys needed. |
| Prices, travel times, hike figures, city ratings | Planning estimates written for this app. Check before you book. |

Not included: live hostel availability, reviews and ticket prices. Those need partner accounts with the booking sites, so the app links to them instead. Nothing is ever booked for you.

## Working on it

```bash
npm run dev     # with npm start running in another window
npm test
npm run build   # rewrites waypost.html
npm run test:browser   # needs Playwright installed
```

`src/engine` holds the route planner, budget, scheduler and assistant tools with no interface code. `src/data` holds the cities, transport and places. `src/ui` holds the screens. `server` holds the local server and database. `scripts` holds the tools that built the data.
