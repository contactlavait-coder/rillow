# Deploying Rillow

## Current deployment

- **Netlify project:** `rillow-ru`
- **Site ID:** `fba2af28-2f55-47eb-8917-6273b4079d9f`
- **URL:** https://rillow-ru.netlify.app
- **Dashboard:** https://app.netlify.com/projects/rillow-ru
- Password protection and SSO gating are **off** — the site is publicly viewable.

## Build

Netlify runs `npm run build` on Node 22 and publishes `dist/` (set in
`netlify.toml`, so no dashboard configuration is needed).

`netlify.toml` also provides:
- an SPA fallback (`/* -> /index.html 200`) so deep links like
  `/listing/moskva-yasenevo-apartment-10001` resolve on refresh
- `Cache-Control: immutable` for hashed assets in `/assets/*`, one week for `/img/*`
- `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`

## Redeploying

From the project directory:

```bash
npm run build
npx netlify deploy --prod --dir=dist --site fba2af28-2f55-47eb-8917-6273b4079d9f
```

Or connect the repo in the Netlify dashboard for push-to-deploy — the build
command and publish directory are already declared in `netlify.toml`.

## Pointing rillow.ru at it

1. Netlify → project → **Domain management** → **Add domain** → `rillow.ru`.
2. Either delegate the domain to Netlify's nameservers, or add the `A` /
   `CNAME` records Netlify shows for an external DNS provider.
3. Netlify provisions the Let's Encrypt certificate automatically once DNS
   resolves; add `www.rillow.ru` as a redirect to the apex at the same time.

`index.html` already declares `https://rillow.ru/` as canonical and
`public/sitemap.xml` lists all 148 URLs against that host, so no code change is
needed when the domain goes live.

## Environment variables

| Variable | Effect |
|---|---|
| `VITE_SUPABASE_URL` | With the anon key, switches auth from the browser-only provider to real Supabase accounts |
| `VITE_SUPABASE_ANON_KEY` | as above — see `docs/AUTH.md` for the migration and RLS policy |

Neither is required; without them the site builds and runs with browser-local
accounts and says so in the UI.

## Things to know before this is a real product

- **The dataset is fictional.** See `docs/DATA.md` for the swap-in points.
- **Mortgage rates are illustrative** and labelled as such in two places.
- **Forms do not submit anywhere.** The booking dialog writes to `localStorage`.
  Wiring it up means posting from `BookShowingModal`'s `submit` handler; Netlify
  Forms is available on the project but currently disabled.
- **Map tiles come from openstreetmap.org.** Fine for a demo; a production site
  at volume should move to a paid tile provider per OSM's usage policy.
- **Photography is CC-licensed material from Wikimedia Commons**, credited under
  every gallery and on `/credits`. Replacing it with your own shoots is a matter
  of swapping `public/img/photos/` and `src/data/photos.json`.
- **Listings a visitor publishes stay in their browser.** Nothing is shared
  between visitors — see `docs/AUTH.md` for what moving that server-side needs.
