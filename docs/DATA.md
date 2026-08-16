# Data model and how to replace the demo feed

Everything under `src/data/` is generated. It is **demonstration content** —
plausible, internally consistent, and labelled as fictional in the site footer.
This document describes the shape so a real feed can be dropped in without
touching the UI.

## Files

| File | Contents | Produced by |
|---|---|---|
| `listings.json` | ~600 listings across every city over 300k | `scripts/generate-data.mjs` |
| `specialists.json` | 92 salaried showing specialists, ≥1 per city | same |
| `articles.json` | 6 bilingual Journal articles | `scripts/articles.source.json` |
| `geo.json` | 64 cities, 388 districts, metro lines | `scripts/cities.mjs` |
| `photos.json` | photo manifest with licence and attribution | `scripts/fetch-photos.mjs` |

Regenerate with `npm run gen` (images + data) or the individual scripts.

## Geography

`scripts/cities.mjs` is the source of truth: every Russian city above roughly
300,000 residents, with its **real administrative districts**.

- `official: true` — the city is formally divided into these городские районы or
  округа (47 of 64 cities).
- `official: false` — the city has no statutory internal division; the names are
  the planning districts and микрорайоны locals actually use (Surgut, Volzhsky,
  Vologda, Kurgan, Podolsk, Balashikha, Krasnoyarsk, Ufa, Rostov, Krasnodar,
  Omsk, Voronezh, Perm, Volgograd, Saratov, Tyumen, Sochi).
- Populations are Rosstat-derived (via statdata.ru, 2024 estimates) and are used
  only to weight how many demo listings each city gets.
- Metro lines are carried for the seven cities with real metro systems.
- Street names are mapped per district for Moscow and Saint Petersburg, and per
  city elsewhere, so an address never lands a Yasenevo flat on a Sokol street.

**Crimea is deliberately excluded.** Sevastopol and Simferopol appear in Russian
statistical lists in this population band, but the property market there sits
under a disputed and separately-sanctioned legal regime. A demo should not
quietly take a position on that. Adding them is a matter of appending two
entries to `CITIES`.

**Coverage rule:** the generator gives every one of the 388 districts at least
one listing before distributing the remaining budget by city weight. A city page
that lists 72 districts and then shows nothing for a third of them reads as
broken.

## Listing shape

```jsonc
{
  "id": "RL-10001",
  "slug": "moskva-khamovniki-apartment-10001",   // route: /listing/:slug
  "dealType": "sale" | "rent",
  "status": "active" | "reserved",
  "source": "rillow" | "user",                    // "user" = published on-site
  "ownerUserId": null,                            // set for user listings
  "propertyType": "apartment|newbuild|studio|house|townhouse|room",
  "price": 34200000,                 // ₽ total for sale, ₽/month for rent
  "priceOld": 37000000,              // null when never repriced
  "perM2": 352577,                   // null for rentals
  "deposit": 93000,                  // rentals only
  "utilities": 9900, "hoaFee": 5200,
  "rooms": 3, "area": 97, "livingArea": 57.2, "kitchenArea": 14.5,
  "landArea": null,                  // houses/townhouses only, sotki
  "floor": 11, "floors": 32, "ceiling": 2.59, "buildYear": 1995,
  "walls": "brick", "renovation": "designer",
  "bathrooms": 3, "bathType": "separate" | "combined",
  "city": "Москва", "cityEn": "Moscow", "cityId": "msk",
  "district": "Хамовники", "districtEn": "Khamovniki",
  "address": "…", "addressEn": "…",
  "metro": { "name": "…", "nameEn": "…", "line": "…", "minutes": 12, "mode": "walk|transport" },
  "lat": 55.79, "lng": 37.57,
  "photos": ["/img/photos/….jpg", "…"],  "plan": "/img/plan-2.svg",
  "features": ["balcony", "parking", "…"],
  "specialistId": "sp-2",
  "listedDate": "2026-06-08", "daysOnMarket": 69,
  "views": 8815, "saves": 252,
  "priceHistory": [ { "date": "…", "price": 0, "from": null, "event": "listed|decrease|increase" } ],
  "rillowEstimate": 36800000,
  "transparency": {
    "docsVerified": true,
    "ownerType": "owner|developer|agency",
    "ownersCount": 1, "ownedSince": 2008,
    "encumbrances": null | "mortgage" | "minor_share",
    "registeredPeople": 2,
    "alternativeDeal": false,
    "cadastralNumber": "74:37:8131514:7304",
    "lastCheck": "2026-07-26",
    "priceVsDistrict": -3.4,          // percent
    "districtAvgPerM2": 352577,
    "districtSample": 7,              // UI hides the comparison below 3
    "showingsLast30": 27, "offersLast30": 4
  },
  "score": 83,                        // composite, drives the default sort
  "title": "…", "titleEn": "…", "description": "…", "descriptionEn": "…"
}
```

Bilingual convention: a field `x` has an English counterpart `xEn`. The
`f(record, 'x')` helper from `useI18n()` picks the right one and falls back to
the Russian value.

## Photography

Real photographs from **Wikimedia Commons**, fetched by
`scripts/fetch-photos.mjs`, restricted to CC0 / public domain / CC BY / CC BY-SA,
downscaled to 1200×850 JPEG. `src/data/photos.json` records the author, licence,
licence URL and source page for each file.

CC BY and CC BY-SA require credit *at the point of use*, so:

- every listing gallery prints the photographers and licences underneath it
  (`PhotoCredits` in `src/pages/Listing.jsx`), and
- `/credits` lists every image the site ships, filterable by room type.

Two things to know about the pipeline:

- **Categories, not search.** Full-text search for "kitchen interior" returns
  building exteriors, museum plaques and scanned documents. `Category:Kitchens`
  returns kitchens. The free-text `QUERIES` block is kept in the script for
  reference but no longer feeds it.
- **Hand culling is still required.** Commons categories contain interiors filed
  under house categories, derelict buildings, product shots and archival
  black-and-white plates. Render a contact sheet, look at it, and delete what
  does not belong. The current library was culled this way.

To swap in your own photography, drop files into `public/img/photos/` and rewrite
`photos.json` with the same shape — or point `photos` at any URL, since the
listing shape takes plain strings.

## Swapping in a real feed

All reads go through `src/lib/filters.js`, the only module that imports the JSON:

1. Replace the imports with your fetch layer, keeping the exported surface:
   `listings`, `allListings()`, `byId`, `bySlug`, `specById`, `search()`,
   `similarTo()`, `comparables()`, `districtStats()`, `districtsWithCounts()`,
   `cityCounts()`.
2. Keep `applyFilters` / `sortListings` — pure functions over the shape above,
   and what the URL-encoded filter state expects.
3. `paramsFromFilters` / `filtersFromParams` define the query-string contract;
   if the backend filters, send the same parameter names.

`setExtraListings()` is how user-published listings are merged into search
without any page knowing where they came from — a server-backed implementation
would call it with rows fetched for the current user, or drop it entirely once
listings live in the same store as the rest.

## Derived fields worth preserving

- `transparency.priceVsDistrict` / `districtSample` are computed across the whole
  dataset after generation. A real implementation should compute them
  server-side over comparable stock.
- `score` combines document verification, absence of encumbrances, private
  ownership, no chain deal, price below district average and freshness. Weights
  are at the bottom of `scripts/generate-data.mjs`.
- `priceHistory` is keyed to the cadastral number in the product narrative, so a
  real feed should track it against the property, not the advert.

## Mortgage rates

`src/lib/mortgage.js` exports `PROGRAMS` with illustrative rates. These are demo
figures and the UI says so, next to the table and under the calculator. Replace
them with a live rates source before this is anything but a demo.
