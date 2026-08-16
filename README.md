# Rillow — rillow.ru

A full real-estate marketplace for the Russian market, modelled on Zillow but
built around a different business model: **every viewing is run by a salaried
Rillow "showing specialist" who earns no commission on the deal.** That single
change is what the product is designed to express — the transparency features
exist because nobody on the Rillow side loses money when a buyer walks away.

**Live:** https://rillow-ru.netlify.app

---

## Scope

| | |
|---|---|
| Cities | **64** — every Russian city above ~300,000 residents |
| Districts | **388** real administrative districts (or planning districts where a city has no statutory division) |
| Listings | **598**, every district covered, sale and rent |
| Specialists | **92**, at least one per city |
| Photography | **382 real photographs** from Wikimedia Commons, CC-licensed and credited |
| Languages | Russian and English, complete — UI, listings, bios, articles |

## What's in the product

| Area | What it does |
|---|---|
| **Home** | Buy/Rent/Sell hero search with district autocomplete, live stats, value props, featured and rental listings, city grid, journal teasers |
| **Search** | Split map + list, 20+ filters, 7 sort orders, URL-encoded state, city clustering on the map, "search this area" bounds lock, saved searches, pagination |
| **Listing** | Photo mosaic + keyboard lightbox with attribution, full spec sheet, **price history chart**, **deal transparency panel**, floor plan, location map, mortgage snapshot, assigned specialist, similar homes, print stylesheet |
| **Accounts** | Sign up / sign in / sign out, profile, password change, dashboard with saved homes, viewings, searches and your own listings |
| **Post a listing** | Eight-step wizard with live preview — deal, address, features, size, photos (upload or pick from the library), price with a Rillow Estimate suggestion, transparency disclosures, review. Publishes straight into search |
| **Booking** | Date/time slot picker, in-person or live video, persisted to the account |
| **Sell** | Rillow Estimate over district data — a *range* plus comparables and a fixed-fee comparison against a 2% commission |
| **Mortgage** | Annuity calculator with amortisation chart, reverse affordability calculator, programme table |
| **Specialists** | Roster filterable by city, each bookable |
| **Contact** | Departmental contact form, office list, FAQ, and a note on how specialist complaints are routed |
| **About** | The argument: the problem, what changed, a side-by-side against the commission model, six public commitments |
| **Journal / Saved / Compare / Credits** | Six long-form articles; saved homes, searches and viewings; 4-way comparison across 23 attributes; full photo attribution |

### The transparency features

These are what make it Rillow rather than a Zillow clone:

- **Price history by cadastral number.** Delisting and reposting does not reset
  days-on-market. Every change is charted and tabled.
- **Price vs. district average** on every sale listing — including when the home
  is priced *above* it. Suppressed below three comparables rather than implying
  precision that isn't there.
- **Deal transparency panel**: title verification with a date, encumbrances,
  owner type and tenure, registered residents, chain-deal risk, cadastral
  number, 30-day viewing and offer counts.
- **Rillow Estimate** always shows a range, never one confident number.
- **Salary, not commission** appears on every specialist card, booking dialog
  and the listing wizard.

## Stack

- **React 19** + **Vite 8**, route-level code splitting
- **react-router 7**
- **Tailwind CSS 3.4**, red-first brand palette (`brand-600 #E4002B`)
- **Leaflet / react-leaflet**, OpenStreetMap tiles, city clustering
- **Supabase** (optional) for real accounts — see `docs/AUTH.md`
- **No CDN dependencies.** Fonts (Inter, Manrope) and Leaflet's stylesheet ship
  from npm, so the site renders identically on restricted networks — a real
  consideration for a `.ru` audience.

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # -> dist/
npm run preview    # production build on :4173
```

Regenerating content:

```bash
npm run gen           # drawn illustrations + dataset
npm run gen:data      # src/data/*.json from scripts/cities.mjs + photos.json
node scripts/fetch-photos.mjs   # top up photography from Wikimedia Commons
```

The data generator is deterministic — the same seed always produces the same
listings, so screenshots and tests stay stable.

## Layout

```
rillow/
├── netlify.toml            deploy config, SPA fallback, security + cache headers
├── scripts/
│   ├── cities.mjs           64 cities, 388 districts, metro, streets
│   ├── generate-data.mjs    listings, specialists, geo
│   ├── generate-images.mjs  drawn fallback library + floor plans + portraits
│   └── fetch-photos.mjs     CC-licensed photography from Wikimedia Commons
├── public/
│   ├── img/photos/          382 real photographs
│   ├── img/                 floor plans, portraits, drawn fallbacks
│   └── favicon.svg  robots.txt  sitemap.xml  _redirects
├── src/
│   ├── main.jsx  App.jsx  i18n.jsx  i18nExtra.js
│   ├── lib/       filters, format, mortgage, storage, store, photos, imageResize
│   ├── lib/auth/  provider interface + browser and Supabase implementations
│   ├── components/ 13 components
│   ├── pages/      17 routes
│   ├── data/       generated JSON
│   └── styles/index.css
└── smoke.mjs               29-check Playwright suite
```

## Testing

```bash
npm run build && npm run preview   # one shell
node smoke.mjs                     # another
```

29 user journeys in a real browser, each in a clean context, failing on any
console error. **29/29 passing.** Details and the full bug log: `docs/QA.md`.

## Documentation

| File | Contents |
|---|---|
| `docs/DATA.md` | geography, listing schema, photography pipeline, how to plug in a real feed |
| `docs/AUTH.md` | the two auth providers and how to turn on Supabase |
| `docs/BRAND.md` | logo, colour, type, chart palette, voice |
| `docs/DEPLOY.md` | redeploying, env vars, pointing rillow.ru at the site |
| `docs/QA.md` | test results, every bug found and fixed, known limitations |

## About the data

Every listing, price and specialist is **generated demonstration content**,
stated as such in the site footer. Photographs are real and CC-licensed but do
not depict the homes described — credited under every gallery and on `/credits`.
