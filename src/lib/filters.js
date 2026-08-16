import listings from '../data/listings.json';
import specialists from '../data/specialists.json';
import geo from '../data/geo.json';

export { listings, specialists, geo };

const baseById = new Map(listings.map((l) => [l.id, l]));
const baseBySlug = new Map(listings.map((l) => [l.slug, l]));

/**
 * Listings created by the visitor live alongside the generated dataset. The
 * store pushes them in here whenever they change, so search, lookups and the
 * district statistics all see them without any page knowing where they came
 * from. Components that need to react to the change watch the store's
 * `listingsVersion`.
 */
let extra = [];
let extraById = new Map();
let extraBySlug = new Map();

export function setExtraListings(arr) {
  extra = Array.isArray(arr) ? arr : [];
  extraById = new Map(extra.map((l) => [l.id, l]));
  extraBySlug = new Map(extra.map((l) => [l.slug, l]));
}

/** User listings first: a freshly published home should be findable at once. */
export const allListings = () => (extra.length ? extra.concat(listings) : listings);

export const byId = { get: (id) => extraById.get(id) || baseById.get(id) };
export const bySlug = { get: (slug) => extraBySlug.get(slug) || baseBySlug.get(slug) };
export const specById = new Map(specialists.map((s) => [s.id, s]));

export const PROPERTY_TYPES = [
  { id: 'apartment', ru: 'Квартира', en: 'Apartment' },
  { id: 'newbuild', ru: 'Новостройка', en: 'New development' },
  { id: 'studio', ru: 'Студия', en: 'Studio' },
  { id: 'house', ru: 'Дом', en: 'House' },
  { id: 'townhouse', ru: 'Таунхаус', en: 'Townhouse' },
  { id: 'room', ru: 'Комната', en: 'Room' },
];

export const RENOVATIONS = [
  { id: 'designer', ru: 'Дизайнерский', en: 'Designer' },
  { id: 'euro', ru: 'Евроремонт', en: 'Modern' },
  { id: 'cosmetic', ru: 'Косметический', en: 'Cosmetic' },
  { id: 'needs', ru: 'Требует ремонта', en: 'Needs work' },
  { id: 'shell', ru: 'Без отделки', en: 'Shell' },
];

export const FEATURES = [
  { id: 'balcony', ru: 'Балкон', en: 'Balcony' }, { id: 'loggia', ru: 'Лоджия', en: 'Loggia' },
  { id: 'parking', ru: 'Парковка', en: 'Parking' }, { id: 'concierge', ru: 'Консьерж', en: 'Concierge' },
  { id: 'lift', ru: 'Лифт', en: 'Elevator' }, { id: 'freight_lift', ru: 'Грузовой лифт', en: 'Freight elevator' },
  { id: 'furniture', ru: 'С мебелью', en: 'Furnished' }, { id: 'appliances', ru: 'Техника', en: 'Appliances' },
  { id: 'ac', ru: 'Кондиционер', en: 'Air conditioning' }, { id: 'floor_heating', ru: 'Тёплый пол', en: 'Underfloor heating' },
  { id: 'playground', ru: 'Детская площадка', en: 'Playground' }, { id: 'closed_yard', ru: 'Закрытый двор', en: 'Gated courtyard' },
  { id: 'pets', ru: 'Можно с животными', en: 'Pets allowed' }, { id: 'kids', ru: 'Можно с детьми', en: 'Kids welcome' },
  { id: 'view', ru: 'Панорамный вид', en: 'Panoramic view' }, { id: 'terrace', ru: 'Терраса', en: 'Terrace' },
  { id: 'storage', ru: 'Кладовая', en: 'Storage room' }, { id: 'smart', ru: 'Умный дом', en: 'Smart home' },
  { id: 'fireplace', ru: 'Камин', en: 'Fireplace' }, { id: 'sauna', ru: 'Сауна', en: 'Sauna' },
];

export const featureLabel = (id, lang) => {
  const f = FEATURES.find((x) => x.id === id);
  return f ? f[lang === 'en' ? 'en' : 'ru'] : id;
};
export const typeLabel = (id, lang) => {
  const t = PROPERTY_TYPES.find((x) => x.id === id);
  return t ? t[lang === 'en' ? 'en' : 'ru'] : id;
};
export const renovationLabel = (id, lang) => {
  const rv = RENOVATIONS.find((x) => x.id === id);
  return rv ? rv[lang === 'en' ? 'en' : 'ru'] : id;
};

export const SORTS = ['relevance', 'priceAsc', 'priceDesc', 'newest', 'areaDesc', 'perM2', 'daysAsc'];

export const DEFAULT_FILTERS = {
  deal: 'sale',
  q: '',
  city: '',
  districts: [],
  types: [],
  rooms: [],
  priceMin: '',
  priceMax: '',
  areaMin: '',
  areaMax: '',
  yearMin: '',
  metroMax: '',
  renovations: [],
  features: [],
  notFirstFloor: false,
  notLastFloor: false,
  verifiedOnly: false,
  noEncumbrance: false,
  belowMarket: false,
  sort: 'relevance',
  page: 1,
};

/* ------------------------------------------------------- URL <-> filter state */
const LIST_KEYS = ['districts', 'types', 'rooms', 'renovations', 'features'];
const BOOL_KEYS = ['notFirstFloor', 'notLastFloor', 'verifiedOnly', 'noEncumbrance', 'belowMarket'];
const NUM_KEYS = ['priceMin', 'priceMax', 'areaMin', 'areaMax', 'yearMin', 'metroMax'];

export function filtersFromParams(params) {
  const f = { ...DEFAULT_FILTERS, districts: [], types: [], rooms: [], renovations: [], features: [] };
  const get = (k) => params.get(k);
  if (get('deal') === 'rent') f.deal = 'rent';
  if (get('q')) f.q = get('q');
  if (get('city')) f.city = get('city');
  LIST_KEYS.forEach((k) => {
    const v = get(k);
    if (v) f[k] = v.split(',').filter(Boolean).map((x) => (k === 'rooms' ? Number(x) : x));
  });
  NUM_KEYS.forEach((k) => { const v = get(k); if (v) f[k] = v; });
  BOOL_KEYS.forEach((k) => { if (get(k) === '1') f[k] = true; });
  if (SORTS.includes(get('sort'))) f.sort = get('sort');
  const p = Number(get('page'));
  f.page = Number.isFinite(p) && p > 0 ? p : 1;
  return f;
}

export function paramsFromFilters(f) {
  const p = new URLSearchParams();
  if (f.deal !== 'sale') p.set('deal', f.deal);
  if (f.q) p.set('q', f.q);
  if (f.city) p.set('city', f.city);
  LIST_KEYS.forEach((k) => { if (f[k] && f[k].length) p.set(k, f[k].join(',')); });
  NUM_KEYS.forEach((k) => { if (f[k] !== '' && f[k] !== null && f[k] !== undefined) p.set(k, String(f[k])); });
  BOOL_KEYS.forEach((k) => { if (f[k]) p.set(k, '1'); });
  if (f.sort && f.sort !== 'relevance') p.set('sort', f.sort);
  if (f.page && f.page > 1) p.set('page', String(f.page));
  return p;
}

/** How many "real" filters are on — drives the badge on the Filters button. */
export function activeFilterCount(f) {
  let n = 0;
  LIST_KEYS.forEach((k) => { if (f[k] && f[k].length) n += 1; });
  NUM_KEYS.forEach((k) => { if (f[k] !== '' && f[k] !== null && f[k] !== undefined) n += 1; });
  BOOL_KEYS.forEach((k) => { if (f[k]) n += 1; });
  if (f.city) n += 1;
  return n;
}

/* ------------------------------------------------------------------ searching */
const norm = (s) => (s || '').toString().toLowerCase().replace(/ё/g, 'е').trim();

/** Free-text match across city, district, metro, street, complex and id. */
export function matchesQuery(l, q) {
  const n = norm(q);
  if (!n) return true;
  const hay = [
    l.city, l.cityEn, l.district, l.districtEn, l.street, l.address, l.addressEn,
    l.complex, l.metro?.name, l.metro?.nameEn, l.id, l.propertyTypeRu, l.propertyTypeEn,
  ].map(norm).join(' | ');
  return n.split(/[\s,]+/).filter(Boolean).every((tok) => hay.includes(tok));
}

export function applyFilters(list, f) {
  return list.filter((l) => {
    if (l.dealType !== f.deal) return false;
    if (f.city && l.cityId !== f.city) return false;
    if (f.districts.length && !f.districts.includes(l.district)) return false;
    if (f.types.length && !f.types.includes(l.propertyType)) return false;
    if (f.rooms.length) {
      const hit = f.rooms.some((r) => (r === 5 ? l.rooms >= 5 : l.rooms === r));
      if (!hit) return false;
    }
    if (f.priceMin && l.price < Number(f.priceMin)) return false;
    if (f.priceMax && l.price > Number(f.priceMax)) return false;
    if (f.areaMin && l.area < Number(f.areaMin)) return false;
    if (f.areaMax && l.area > Number(f.areaMax)) return false;
    if (f.yearMin && l.buildYear < Number(f.yearMin)) return false;
    if (f.metroMax) {
      if (!l.metro) return false;
      if (l.metro.minutes > Number(f.metroMax)) return false;
    }
    if (f.renovations.length && !f.renovations.includes(l.renovation)) return false;
    if (f.features.length && !f.features.every((x) => l.features.includes(x))) return false;
    if (f.notFirstFloor && l.floor === 1) return false;
    if (f.notLastFloor && l.floor !== null && l.floor === l.floors) return false;
    if (f.verifiedOnly && !l.transparency.docsVerified) return false;
    if (f.noEncumbrance && l.transparency.encumbrances) return false;
    if (f.belowMarket && !(l.transparency.priceVsDistrict < 0)) return false;
    if (!matchesQuery(l, f.q)) return false;
    return true;
  });
}

export function sortListings(list, sort) {
  const a = [...list];
  switch (sort) {
    case 'priceAsc': return a.sort((x, y) => x.price - y.price);
    case 'priceDesc': return a.sort((x, y) => y.price - x.price);
    case 'newest': return a.sort((x, y) => x.daysOnMarket - y.daysOnMarket);
    case 'areaDesc': return a.sort((x, y) => y.area - x.area);
    case 'perM2': return a.sort((x, y) => (x.perM2 || x.price / x.area) - (y.perM2 || y.price / y.area));
    case 'daysAsc': return a.sort((x, y) => x.daysOnMarket - y.daysOnMarket);
    default:
      return a.sort((x, y) => y.score - x.score || x.daysOnMarket - y.daysOnMarket);
  }
}

export function search(f) {
  return sortListings(applyFilters(allListings(), f), f.sort);
}

/** Similar homes: same city, same deal, nearby size and price. */
export function similarTo(l, limit = 4) {
  return allListings()
    .filter((x) => x.id !== l.id && x.cityId === l.cityId && x.dealType === l.dealType)
    .map((x) => {
      const priceDelta = Math.abs(x.price - l.price) / l.price;
      const areaDelta = Math.abs(x.area - l.area) / l.area;
      const sameDistrict = x.district === l.district ? 0 : 0.35;
      const sameRooms = x.rooms === l.rooms ? 0 : 0.2;
      return { x, d: priceDelta + areaDelta + sameDistrict + sameRooms };
    })
    .sort((a, b) => a.d - b.d)
    .slice(0, limit)
    .map((r) => r.x);
}

/** Comparable sold/listed homes used by the Rillow Estimate on /sell. */
export function comparables({ cityId, district, area: a, rooms }, limit = 6) {
  return allListings()
    .filter((l) => l.dealType === 'sale' && l.cityId === cityId && (!district || l.district === district))
    .map((l) => ({ l, d: Math.abs(l.area - a) / Math.max(a, 1) + (l.rooms === rooms ? 0 : 0.25) }))
    .sort((x, y) => x.d - y.d)
    .slice(0, limit)
    .map((r) => r.l);
}

/** District average ₽/m² for a city, used by the estimate + market stats. */
export function districtStats(cityId) {
  const rows = {};
  allListings().filter((l) => l.dealType === 'sale' && l.cityId === cityId).forEach((l) => {
    (rows[l.district] ||= []).push(l);
  });
  return Object.entries(rows).map(([district, arr]) => ({
    district,
    count: arr.length,
    avgPerM2: Math.round(arr.reduce((s, l) => s + l.perM2, 0) / arr.length),
    medianPrice: median(arr.map((l) => l.price)),
  })).sort((a, b) => b.avgPerM2 - a.avgPerM2);
}

export function median(nums) {
  if (!nums.length) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}

export const cityById = new Map(geo.map((c) => [c.id, c]));

export function cityCounts(deal = 'sale') {
  const m = {};
  allListings().forEach((l) => { if (l.dealType === deal) m[l.cityId] = (m[l.cityId] || 0) + 1; });
  return m;
}

/** Districts of a city that actually have stock, with counts. */
export function districtsWithCounts(cityId, deal) {
  const m = new Map();
  allListings().forEach((l) => {
    if (l.cityId !== cityId) return;
    if (deal && l.dealType !== deal) return;
    m.set(l.district, (m.get(l.district) || 0) + 1);
  });
  const city = cityById.get(cityId);
  // Include districts with no stock so the filter reflects the real city.
  city?.districts?.forEach((d) => { if (!m.has(d.ru)) m.set(d.ru, 0); });
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ru'));
}
