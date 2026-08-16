# QA notes

## Automated

`smoke.mjs` — 29 Playwright checks against the production build, each in a clean
browser context, failing the run on any page JavaScript error.

```
home renders in Russian by default          publishing a listing puts it in search and in my account
language toggle switches RU <-> EN          create wizard blocks advancing past an empty address
hero search navigates to results            contact form submits and stores the message
filter drawer applies a filter (URL)        credits page lists photo attribution
sort changes result order                   every city is represented in search
saving a home increments the counter        district filter is populated for a mid-size city
compare tray fills, compare table renders   sign up creates an account, lands on dashboard
listing detail: price history + transparency  sign up rejects a mismatched password
gallery lightbox opens and closes           sign out then sign back in
booking flow completes and is stored        wrong password is rejected
mortgage calculator recomputes              passwords are never stored in clear text
sell estimate recomputes on area change     /create is gated behind sign-in
specialists page lists the roster           mobile home renders without overflow
journal article opens                       mobile search renders without overflow
unknown route renders 404
```

Status at hand-off: **29/29 passing, no console errors.**

Run it with the production build served locally:

```bash
npm run build && npm run preview   # one shell
node smoke.mjs                     # another
```

## Bugs found and fixed

### Round one

| Bug | Cause | Fix |
|---|---|---|
| Clicking a listing card's photo did nothing | Hover strips for flicking through photos were `<button>`s calling `preventDefault()`, swallowing the click on the wrapping link | Strips are non-interactive `<span>`s that only listen for `mouseenter` |
| **Navigating away from `/search` changed the URL but never rendered the new page** | Leaflet fires `moveend` for programmatic fits and sub-pixel nudges; each set state in the parent, and the render churn starved React's route transition so it never committed | `BoundsWatcher` compares against the previous rectangle and reports only real movement; the marker array is memoised |
| Map tiles escaped their container, blowing page width to 3778px | Leaflet's stylesheet was loaded from unpkg and can fail | Leaflet CSS and both fonts bundled from npm — no CDN dependency |
| "+21,9% below district average" | `pct()` prepends a sign, applied to an already-absolute value | Magnitude formatted directly |
| Price shown as "81,4 млн ₽" in English | Compact number formatting hardcoded to Russian units | Formatters read an ambient locale published by the i18n provider |
| "Студия студия", "1-комн. комната" | Naive title template concatenated room count with a self-naming type | Studios and rooms name themselves |
| "1-room house, 211 m²" | House room counts drawn independently of floor area | Houses derive rooms from area (min 3) |
| Houses illustrated with 12-storey blocks | One exterior generator for all property types | Separate house generator (later replaced by real photography) |
| Wooden 20-storey apartment building | Wall material picked from the full list for every type | Timber restricted to detached houses |
| "Price vs district average: 0,0%" | Districts with one listing average to that listing | Hidden below three comparables, with an explicit "not enough data" row |
| Price-history chart of a single unchanging point | Charted regardless of whether there was anything to chart | Flat listings show a written record instead |
| Metro station and street unrelated to the district | Both picked at random from a city-wide pool | Hand-mapped district → streets and district → metro |
| Specialist portraits didn't match name gender | Hair length was random | Tied to the parity that picks the name |
| Decimal dots in Russian body copy | `String(n)` | Comma formatting throughout RU strings |
| Compare icon read as `</>` | Chevron-based glyph | Redrawn as two bars |

### Round two

| Bug | Cause | Fix |
|---|---|---|
| **21 Moscow districts, including Khamovniki, had no listings at all** | Listings were distributed by city weight and then assigned a random district, so a 72-district city with 98 listings left a third empty | The generator seeds one listing per district first (all 388), then distributes the remaining budget by weight |
| **457 map pins collapsed into one blob at country zoom** | Every pin rendered at every zoom; with 64 cities the fit-bounds view is the whole country | Below zoom 9 the map clusters to one counted marker per city; clicking flies into it |
| Photo search returned building exteriors, museum plaques and scanned documents for "kitchen" | Commons full-text search ranks on filename and description text | Switched to Commons **categories**; the free-text queries are retained in the script for reference but no longer feed it |
| US suburban houses and rustic interiors used as Russian listing covers | `Category:Detached houses` / `Cottages` are global and contain interiors filed under house categories | Hand-culled against rendered contact sheets — 170 images removed across three passes |
| A stone eagle sculpture used as a room's cover photo | Architectural detail close-ups sat in the exterior pool | Same cull |
| 268 MB of imagery | Commons thumbnails fetched at 1600px | Re-encoded to 1200×850 JPEG q72 — 46 MB for 382 photos |
| Dachas priced at 59M ₽ | Houses used the city's apartment ₽/m² anchor with only a 0.72 discount, and areas ran to 420 m² | Discount to 0.46 and areas capped at 260 m² — median house now 10.9M ₽ |
| `getSession` crash risk on a provider without live updates | `onChange` is optional on the provider interface | Guarded and wrapped in try/catch |

## Known limitations

- **Map tiles could not be verified from the build environment** — outbound
  connections to `tile.openstreetmap.org` are blocked there. The Leaflet
  container, pins, clustering, popups, bounds logic and clipping are all
  verified; tile imagery appears on first load in a normal browser.
- **The deployed bundle hash is checked against the locally tested build** to
  confirm the tested artefact is the one serving.
- **Initial payload is heavy.** `listings.json` is ~2 MB raw / ~300 KB gzipped
  and lands in the first chunk because the home page reads it. For a portal this
  size the right fix is to serve listings from an API or a fetched JSON with a
  slim bundled index; `docs/DATA.md` describes the seam.
- **No password reset** in either auth provider — see `docs/AUTH.md`.
- **User listings are browser-local** even when Supabase is configured.
- **Photo culling is manual.** Commons categories still contain material that
  does not belong in a property gallery; a new fetch needs a fresh visual pass.
- **No unit tests.** The pure logic that would benefit most (`mortgage.js`,
  `filters.js`, `localProvider.js`) is worth covering if this goes further.
- **No server-side rendering**, so listing pages are not individually crawlable
  without prerendering. The sitemap lists all 680 URLs; prerendering is the next
  SEO move.
