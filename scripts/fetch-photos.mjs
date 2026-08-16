/**
 * Real property photography from Wikimedia Commons.
 *
 * Commons is the one large photo source that is keyless, permissively licensed
 * and stable. We search a fixed set of queries, keep only files under CC0 /
 * public-domain / CC-BY / CC-BY-SA, download a 1600px-wide thumbnail, and write
 * an attribution manifest that the site renders next to every gallery.
 *
 *   node scripts/fetch-photos.mjs            # fetch missing images
 *   node scripts/fetch-photos.mjs --force    # re-fetch everything
 *
 * Output: public/img/photos/<slug>.jpg  +  src/data/photos.json
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = resolve(ROOT, 'public/img/photos');
const MANIFEST = resolve(ROOT, 'src/data/photos.json');
mkdirSync(OUT_DIR, { recursive: true });

const UA = 'RillowDemoSiteBuild/1.0 (https://rillow-ru.netlify.app; demo project)';
const API = 'https://commons.wikimedia.org/w/api.php';
const FORCE = process.argv.includes('--force');

/**
 * Commons categories are far more precise than full-text search — searching
 * "kitchen interior" returns building exteriors and scanned documents, while
 * Category:Kitchens returns kitchens. Categories are the primary source; the
 * free-text QUERIES below are a secondary top-up.
 */
const CATEGORIES = [
  { kind: 'exterior', want: 22, cat: 'Category:Apartment buildings in Russia' },
  { kind: 'exterior', want: 18, cat: 'Category:Residential buildings in Moscow' },
  { kind: 'exterior', want: 14, cat: 'Category:Residential buildings in Saint Petersburg' },
  { kind: 'exterior', want: 12, cat: 'Category:Khrushchyovkas' },
  { kind: 'exterior', want: 12, cat: 'Category:Apartment buildings in Yekaterinburg' },
  { kind: 'exterior', want: 10, cat: 'Category:Residential buildings in Kazan' },
  { kind: 'exterior', want: 10, cat: 'Category:Apartment buildings in Novosibirsk' },

  { kind: 'house', want: 16, cat: 'Category:Wooden houses in Russia' },
  { kind: 'house', want: 12, cat: 'Category:Detached houses' },
  { kind: 'house', want: 10, cat: 'Category:Dachas' },
  { kind: 'house', want: 10, cat: 'Category:Cottages' },

  { kind: 'living', want: 60, cat: 'Category:Living rooms' },
  { kind: 'living', want: 14, cat: 'Category:Interiors of apartments' },
  { kind: 'kitchen', want: 70, cat: 'Category:Kitchens' },
  { kind: 'kitchen', want: 40, cat: 'Category:Domestic kitchens' },
  { kind: 'bedroom', want: 60, cat: 'Category:Bedrooms' },
  { kind: 'bathroom', want: 60, cat: 'Category:Bathrooms' },
  { kind: 'hallway', want: 40, cat: 'Category:Hallways' },
  { kind: 'hallway', want: 30, cat: 'Category:Corridors' },
  { kind: 'view', want: 40, cat: 'Category:Balconies' },
  { kind: 'view', want: 10, cat: 'Category:Views from windows' },
];

/** Titles that betray a scan, plaque, map or diagram rather than a photograph. */
const JUNK = /(marker|plaque|sign|page|map|plan|diagram|drawing|engraving|blueprint|logo|coat of arms|postcard|stamp|newspaper|document|poster|chart|graph|schema|axonometr|elevation drawing)/i;

/** Categories of query, each mapped to the slot it fills in a listing gallery. */
const QUERIES = [
  // --- exteriors: Russian residential stock ---
  { kind: 'exterior', want: 8, q: 'apartment building Moscow residential' },
  { kind: 'exterior', want: 8, q: 'residential building Saint Petersburg facade' },
  { kind: 'exterior', want: 6, q: 'Khrushchyovka panel building' },
  { kind: 'exterior', want: 6, q: 'residential complex Russia new building' },
  { kind: 'exterior', want: 6, q: 'Stalinist architecture residential building' },
  { kind: 'exterior', want: 6, q: 'housing estate Yekaterinburg Novosibirsk building' },
  { kind: 'exterior', want: 5, q: 'brick apartment house Russia street' },
  { kind: 'exterior', want: 5, q: 'high-rise residential tower Russia' },

  // --- houses ---
  { kind: 'house', want: 8, q: 'wooden house Russia village' },
  { kind: 'house', want: 6, q: 'cottage house Russia suburban' },
  { kind: 'house', want: 5, q: 'dacha house Russia' },
  { kind: 'house', want: 5, q: 'townhouse row houses residential' },

  // --- interiors ---
  { kind: 'living', want: 12, q: 'living room interior apartment' },
  { kind: 'living', want: 8, q: 'sitting room interior sofa window' },
  { kind: 'kitchen', want: 12, q: 'kitchen interior apartment modern' },
  { kind: 'kitchen', want: 6, q: 'kitchen dining room interior house' },
  { kind: 'bedroom', want: 12, q: 'bedroom interior bed window' },
  { kind: 'bathroom', want: 10, q: 'bathroom interior tiles sink' },
  { kind: 'hallway', want: 8, q: 'hallway corridor interior apartment' },
  { kind: 'view', want: 8, q: 'balcony view city apartment window' },
];

const ALLOWED = [
  /^cc0/i, /^cc[-\s]?by([-\s]?sa)?([-\s]?\d(\.\d)?)?$/i, /^public domain$/i,
  /^pd/i, /^cc[-\s]?by[-\s]?sa/i, /^cc[-\s]?by/i, /^attribution$/i,
];
const isAllowed = (lic) => !!lic && ALLOWED.some((re) => re.test(lic.trim()));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(params, attempt = 0) {
  const url = `${API}?${new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params })}`;
  const res = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA } });
  const text = await res.text();
  if (text.startsWith('You are making too many requests')) {
    if (attempt > 6) throw new Error('rate limited after 6 retries');
    const wait = 8000 * (attempt + 1);
    console.log(`  rate limited, backing off ${wait / 1000}s…`);
    await sleep(wait);
    return api(params, attempt + 1);
  }
  try {
    return JSON.parse(text);
  } catch {
    if (attempt > 4) throw new Error(`bad JSON: ${text.slice(0, 120)}`);
    await sleep(5000);
    return api(params, attempt + 1);
  }
}

const clean = (html) => (html || '')
  .replace(/<[^>]*>/g, '')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, 120);

const slugify = (s) => s
  .replace(/^File:/, '')
  .replace(/\.[a-z]+$/i, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '')
  .slice(0, 56);

async function categoryFiles(cat, limit) {
  const data = await api({
    action: 'query', list: 'categorymembers', cmtitle: cat, cmtype: 'file',
    cmlimit: String(Math.min(200, limit * 6)),
  });
  return (data?.query?.categorymembers || []).map((r) => r.title);
}

async function searchFiles(q, limit) {
  const data = await api({
    action: 'query', list: 'search', srsearch: `${q} filetype:bitmap`,
    srnamespace: '6', srlimit: String(Math.min(50, limit * 4)),
  });
  return (data?.query?.search || []).map((r) => r.title);
}

async function fileInfo(titles) {
  const data = await api({
    action: 'query', titles: titles.join('|'), prop: 'imageinfo',
    iiprop: 'url|size|extmetadata|mime', iiurlwidth: '1600',
  });
  return data?.query?.pages || [];
}

async function download(url, dest, attempt = 0) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (res.status === 429 || res.status === 503) {
    // Commons throttles image serving separately from the API — back off hard.
    if (attempt > 4) throw new Error(`HTTP ${res.status} after retries`);
    const wait = 20_000 * (attempt + 1);
    console.log(`  image throttled, waiting ${wait / 1000}s…`);
    await sleep(wait);
    return download(url, dest, attempt + 1);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 12_000) throw new Error('suspiciously small');
  writeFileSync(dest, buf);
  return buf.length;
}

/* ------------------------------------------------------------------- main */
const existing = existsSync(MANIFEST) && !FORCE ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : { photos: [] };
const seen = new Set(existing.photos.map((p) => p.file));
const photos = FORCE ? [] : [...existing.photos];

/*
 * Categories only. The free-text QUERIES below produced building exteriors,
 * museum plaques and scanned documents when asked for kitchens, and every one
 * of those had to be culled by hand — so they are kept for reference but no
 * longer feed the pipeline.
 */
const SOURCES = CATEGORIES.map((c) => ({ ...c, q: c.cat, fetch: () => categoryFiles(c.cat, c.want) }));
void QUERIES;

for (const { kind, want, q, fetch: getTitles } of SOURCES) {
  const have = photos.filter((p) => p.kind === kind && p.query === q).length;
  if (have >= want) { console.log(`skip  ${kind.padEnd(9)} "${q}" (${have}/${want})`); continue; }

  console.log(`fetch ${kind.padEnd(9)} "${q}"`);
  let titles;
  try {
    titles = await getTitles();
  } catch (e) {
    console.log(`  search failed: ${e.message}`);
    continue;
  }
  titles = titles.filter((t) => !JUNK.test(t));
  await sleep(1200);

  let taken = have;
  for (let i = 0; i < titles.length && taken < want; i += 10) {
    const batch = titles.slice(i, i + 10);
    let pages;
    try {
      pages = await fileInfo(batch);
    } catch (e) {
      console.log(`  info failed: ${e.message}`);
      continue;
    }
    await sleep(1200);

    for (const page of pages) {
      if (taken >= want) break;
      const ii = page.imageinfo?.[0];
      if (!ii) continue;
      if (!/^image\/(jpeg|png|webp)$/.test(ii.mime || '')) continue;
      if ((ii.width || 0) < 900 || (ii.height || 0) < 600) continue;
      if (JUNK.test(page.title)) continue;
      // Reject extreme aspect ratios: panoramas and scanned pages, not rooms.
      const ratio = (ii.width || 1) / (ii.height || 1);
      if (ratio < 0.75 || ratio > 2.4) continue;

      const meta = ii.extmetadata || {};
      const license = clean(meta.LicenseShortName?.value);
      if (!isAllowed(license)) continue;

      const slug = slugify(page.title);
      if (!slug || seen.has(`${slug}.jpg`)) continue;

      const src = ii.thumburl || ii.url;
      const dest = resolve(OUT_DIR, `${slug}.jpg`);
      try {
        const bytes = await download(src, dest);
        seen.add(`${slug}.jpg`);
        photos.push({
          file: `${slug}.jpg`,
          kind,
          query: q,
          bytes,
          width: ii.thumbwidth || ii.width,
          height: ii.thumbheight || ii.height,
          title: clean(page.title.replace(/^File:/, '')),
          author: clean(meta.Artist?.value) || 'Unknown',
          license,
          licenseUrl: clean(meta.LicenseUrl?.value),
          source: `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title)}`,
        });
        taken += 1;
        process.stdout.write(`  + ${slug.slice(0, 46).padEnd(48)} ${license}\n`);
      } catch (e) {
        process.stdout.write(`  ! ${slug.slice(0, 46)} — ${e.message}\n`);
      }
      await sleep(350);
    }
  }
  saveManifest();
}

saveManifest();
const byKind = photos.reduce((m, p) => { m[p.kind] = (m[p.kind] || 0) + 1; return m; }, {});
console.log('\ntotal:', photos.length, JSON.stringify(byKind));

/** Written after every source so an interrupted run keeps what it downloaded. */
function saveManifest() {
  writeFileSync(MANIFEST, JSON.stringify({
    note: 'Photographs from Wikimedia Commons under CC0 / public domain / CC BY / CC BY-SA. '
        + 'Attribution is rendered in the listing gallery and on /credits.',
    fetched: photos.length,
    photos,
  }, null, 1));
}
