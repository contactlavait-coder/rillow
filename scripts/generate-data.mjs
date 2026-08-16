/**
 * Rillow demo dataset generator.
 *
 * Deterministic, plausible-looking Russian market data across every city above
 * ~300k residents (see scripts/cities.mjs):
 *   src/data/listings.json     — ~600 listings (sale + rent)
 *   src/data/specialists.json  — salaried showing specialists, one+ per city
 *   src/data/articles.json     — Journal
 *   src/data/geo.json          — cities, districts, metro for filters/autocomplete
 *
 * Photography comes from src/data/photos.json (real, CC-licensed images fetched
 * from Wikimedia Commons by scripts/fetch-photos.mjs). If that manifest is
 * missing the generator falls back to the drawn SVG library so the site still
 * builds.
 *
 * NOTE: demonstration data, not a real feed. docs/DATA.md documents the swap.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CITIES } from './cities.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'src/data');
mkdirSync(OUT, { recursive: true });

const TARGET_LISTINGS = 600;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const rf = (r, a, b, d = 1) => +(a + r() * (b - a)).toFixed(d);
const chance = (r, p) => r() < p;
const shuffle = (r, a) => a.map((v) => [r(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const ruNum = (n) => String(n).replace('.', ',');

/* ------------------------------------------------------------------ photos */
const PHOTO_MANIFEST = resolve(OUT, 'photos.json');
const photoLib = existsSync(PHOTO_MANIFEST) ? JSON.parse(readFileSync(PHOTO_MANIFEST, 'utf8')).photos : [];
const byKind = (k) => photoLib.filter((p) => p.kind === k).map((p) => `/img/photos/${p.file}`);

const POOL = {
  exterior: byKind('exterior'),
  house: byKind('house'),
  living: byKind('living'),
  kitchen: byKind('kitchen'),
  bedroom: byKind('bedroom'),
  bathroom: byKind('bathroom'),
  hallway: byKind('hallway'),
  view: byKind('view'),
};
// Drawn fallbacks keep the build green when the photo manifest is absent.
const FALLBACK = {
  exterior: Array.from({ length: 16 }, (_, i) => `/img/ext-${i + 1}.svg`),
  house: Array.from({ length: 8 }, (_, i) => `/img/house-${i + 1}.svg`),
  interior: Array.from({ length: 24 }, (_, i) => `/img/int-${i + 1}.svg`),
};
const poolOr = (k, fb) => (POOL[k]?.length ? POOL[k] : fb);

/** Deterministic pick from a pool by index, so a listing always gets the same photos. */
const fromPool = (pool, n) => pool[n % pool.length];

/* ------------------------------------------------------------------ dicts */
const PROPERTY_TYPES = [
  { id: 'apartment', ru: 'Квартира', en: 'Apartment', w: 46 },
  { id: 'newbuild', ru: 'Новостройка', en: 'New development', w: 22 },
  { id: 'studio', ru: 'Студия', en: 'Studio', w: 10 },
  { id: 'house', ru: 'Дом', en: 'House', w: 12 },
  { id: 'townhouse', ru: 'Таунхаус', en: 'Townhouse', w: 6 },
  { id: 'room', ru: 'Комната', en: 'Room', w: 4 },
];
const RENOVATIONS = [
  { id: 'designer', ru: 'Дизайнерский ремонт', en: 'Designer renovation', mult: 1.14 },
  { id: 'euro', ru: 'Евроремонт', en: 'Modern renovation', mult: 1.06 },
  { id: 'cosmetic', ru: 'Косметический ремонт', en: 'Cosmetic renovation', mult: 1.0 },
  { id: 'needs', ru: 'Требует ремонта', en: 'Needs renovation', mult: 0.87 },
  { id: 'shell', ru: 'Без отделки', en: 'Shell and core', mult: 0.82 },
];
const WALLS = [['monolith', 'Монолит', 'Monolithic'], ['brick', 'Кирпич', 'Brick'],
  ['panel', 'Панель', 'Panel'], ['block', 'Блочный', 'Block'], ['wood', 'Дерево', 'Timber']];
const FEATURES = [
  ['balcony', 'Балкон', 'Balcony'], ['loggia', 'Лоджия', 'Loggia'], ['parking', 'Парковка', 'Parking'],
  ['concierge', 'Консьерж', 'Concierge'], ['lift', 'Лифт', 'Elevator'], ['freight_lift', 'Грузовой лифт', 'Freight elevator'],
  ['furniture', 'С мебелью', 'Furnished'], ['appliances', 'Техника', 'Appliances'], ['ac', 'Кондиционер', 'Air conditioning'],
  ['floor_heating', 'Тёплый пол', 'Underfloor heating'], ['playground', 'Детская площадка', 'Playground'],
  ['closed_yard', 'Закрытый двор', 'Gated courtyard'], ['pets', 'Можно с животными', 'Pets allowed'],
  ['kids', 'Можно с детьми', 'Kids welcome'], ['view', 'Панорамный вид', 'Panoramic view'],
  ['terrace', 'Терраса', 'Terrace'], ['storage', 'Кладовая', 'Storage room'], ['smart', 'Умный дом', 'Smart home'],
  ['fireplace', 'Камин', 'Fireplace'], ['sauna', 'Сауна', 'Sauna'],
];
const COMPLEXES = ['«Северный порт»', '«Огни Залива»', '«Лесопарковый»', '«Первый Квартал»', '«Резиденция Мира»',
  '«Гринвуд»', '«Академ Парк»', '«Речной»', '«Гранд Виктория»', '«Небо и Дом»', '«Заречный»', '«Панорама»',
  '«Тихий Сад»', '«Меридиан»', '«Новый Берег»', '«Солнечный»', '«Три Реки»', '«Ботаника»', '«Высота»', '«Ривер Парк»'];

const FIRST_M = ['Артём', 'Дмитрий', 'Иван', 'Кирилл', 'Максим', 'Никита', 'Павел', 'Роман', 'Сергей', 'Тимур',
  'Егор', 'Марк', 'Андрей', 'Владимир', 'Георгий', 'Денис', 'Илья', 'Константин', 'Леонид', 'Михаил'];
const FIRST_F = ['Анна', 'Дарья', 'Екатерина', 'Ирина', 'Ксения', 'Мария', 'Ольга', 'Полина', 'София', 'Юлия',
  'Алиса', 'Вера', 'Галина', 'Елена', 'Жанна', 'Зоя', 'Инна', 'Кристина', 'Лидия', 'Наталья'];
const LAST_M = ['Соколов', 'Кузнецов', 'Волков', 'Морозов', 'Лебедев', 'Новиков', 'Зайцев', 'Романов', 'Гусев',
  'Орлов', 'Комаров', 'Панов', 'Ершов', 'Никитин', 'Фомин', 'Белов', 'Тарасов', 'Мельников', 'Щербаков', 'Козлов'];
const LAST_F = LAST_M.map((s) => `${s}а`);

const TRANSLIT_MAP = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const translit = (s) => s.toLowerCase().split('').map((c) => (TRANSLIT_MAP[c] !== undefined ? TRANSLIT_MAP[c] : /[a-z0-9]/.test(c) ? c : '-')).join('')
  .replace(/-+/g, '-').replace(/^-|-$/g, '');
const titleCase = (s) => s.split('-').filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
const translitName = (s) => s.split(' ').map((w) => w.split('').map((ch) => {
  const lower = ch.toLowerCase();
  const m = TRANSLIT_MAP[lower];
  return m === undefined ? ch : (ch === lower ? m : m.charAt(0).toUpperCase() + m.slice(1));
}).join('')).join(' ');

/* ---------------------------------------------------------------- specialists */
function buildSpecialists() {
  const r = rng(20260816);
  const out = [];
  let i = 0;
  for (const city of CITIES) {
    // Headcount scales with how much stock the city carries.
    const n = city.weight >= 40 ? 6 : city.weight >= 15 ? 3 : city.weight >= 8 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const female = i % 2 === 1;
      const first = female ? FIRST_F[(i * 7) % FIRST_F.length] : FIRST_M[(i * 7) % FIRST_M.length];
      const last = female ? LAST_F[(i * 11) % LAST_F.length] : LAST_M[(i * 11) % LAST_M.length];
      const years = rf(r, 1.5, 9, 1);
      const showings = ri(r, 180, 1450);
      const langs = shuffle(r, ['ru', 'en', 'tt', 'zh', 'de']).slice(0, chance(r, 0.45) ? 3 : 2);
      if (!langs.includes('ru')) langs.unshift('ru');
      const specialties = shuffle(r, ['Новостройки', 'Вторичка', 'Загородная', 'Ипотека', 'Аренда', 'Первая покупка', 'Инвестиции']).slice(0, 3);
      const map = {
        'Новостройки': 'New developments', 'Вторичка': 'Resale', 'Загородная': 'Country homes',
        'Ипотека': 'Mortgage', 'Аренда': 'Rentals', 'Первая покупка': 'First-time buyers', 'Инвестиции': 'Investment',
      };
      out.push({
        id: `sp-${i + 1}`,
        name: `${first} ${last}`,
        nameEn: translitName(`${first} ${last}`),
        photo: `/img/agent-${(i % 12) + 1}.svg`,
        cityId: city.id, city: city.ru, cityEn: city.en,
        rating: rf(r, 4.6, 5.0, 2),
        reviews: ri(r, 42, 380),
        showings,
        yearsAtRillow: years,
        languages: langs,
        specialties,
        specialtiesEn: specialties.map((s) => map[s]),
        trainedAt: `Rillow Academy · ${2026 - Math.round(years)}`,
        bio: `Штатный специалист по показам Rillow. Провёл${female ? 'а' : ''} ${showings} показов в городе ${city.ru}. `
          + 'Работает на окладе: доход не зависит от того, купите вы этот объект, другой или не купите ничего.',
        bioEn: `Salaried Rillow showing specialist. Has run ${showings} viewings in ${city.en}. `
          + 'Paid a fixed salary — their income does not change whether you buy this home, another one, or nothing at all.',
        responseMin: ri(r, 4, 25),
        nextSlot: ri(r, 1, 3),
      });
      i += 1;
    }
  }
  return out;
}

/* -------------------------------------------------------------------- copy */
function describeRu(l) {
  const t = [];
  const typeRu = PROPERTY_TYPES.find((p) => p.id === l.propertyType).ru.toLowerCase();
  const head = l.propertyType === 'studio' ? 'Студия'
    : l.propertyType === 'room' ? 'Комната'
      : `${l.rooms}-комнатн${l.propertyType === 'house' || l.propertyType === 'townhouse' ? 'ый' : 'ая'} ${typeRu}`;
  t.push(`${head} площадью ${ruNum(l.area)} м² в районе ${l.district}, ${l.city}.`);
  if (l.propertyType === 'house' || l.propertyType === 'townhouse') {
    t.push(`Участок ${ruNum(l.landArea)} сот., этажей: ${l.floors}, ${l.wallsRu.toLowerCase()}.`);
  } else {
    t.push(`Этаж ${l.floor} из ${l.floors}, потолки ${ruNum(l.ceiling)} м, ${l.wallsRu.toLowerCase()}, ${l.buildYear} год постройки.`);
  }
  t.push(`${l.renovationRu}. Кухня ${ruNum(l.kitchenArea)} м², жилая площадь ${ruNum(l.livingArea)} м².`);
  if (l.metro) t.push(`До метро «${l.metro.name}» — ${l.metro.minutes} мин ${l.metro.mode === 'walk' ? 'пешком' : 'на транспорте'}.`);
  t.push(l.dealType === 'rent'
    ? `Сдаётся напрямую от собственника через Rillow: без комиссии агенту, залог ${(l.deposit / 1000).toFixed(0)} тыс. ₽.`
    : 'Документы проверены юристами Rillow. Показ проводит штатный специалист Rillow — он на окладе и не получает процент от сделки.');
  return t.join(' ');
}
function describeEn(l) {
  const typeEn = PROPERTY_TYPES.find((p) => p.id === l.propertyType).en.toLowerCase();
  const head = l.propertyType === 'studio' ? 'Studio' : l.propertyType === 'room' ? 'Room' : `${l.rooms}-room ${typeEn}`;
  const t = [`${head} of ${l.area} m² in ${l.districtEn}, ${l.cityEn}.`];
  if (l.propertyType === 'house' || l.propertyType === 'townhouse') {
    t.push(`${l.landArea} sotka plot, ${l.floors} floors, ${l.wallsEn.toLowerCase()} construction.`);
  } else {
    t.push(`Floor ${l.floor} of ${l.floors}, ${l.ceiling} m ceilings, ${l.wallsEn.toLowerCase()} building, built in ${l.buildYear}.`);
  }
  t.push(`${l.renovationEn}. Kitchen ${l.kitchenArea} m², living area ${l.livingArea} m².`);
  if (l.metro) t.push(`${l.metro.minutes} min ${l.metro.mode === 'walk' ? 'walk' : 'by transport'} to ${l.metro.nameEn} metro.`);
  t.push(l.dealType === 'rent'
    ? `Listed directly by the owner through Rillow: no agent commission, deposit ${(l.deposit / 1000).toFixed(0)}k ₽.`
    : "Documents verified by Rillow's legal team. Viewings are run by a salaried Rillow specialist who earns no commission on the sale.");
  return t.join(' ');
}

/* ---------------------------------------------------------------- listings */
function buildListings(specialists) {
  const r = rng(778899);
  const typePool = [];
  PROPERTY_TYPES.forEach((t) => { for (let i = 0; i < t.w; i++) typePool.push(t); });

  /*
   * Coverage first, volume second.
   *
   * Every district gets at least one listing — a city page that lists 72
   * districts and then shows nothing for a third of them reads as broken, and
   * the whole point of carrying real administrative geography is that you can
   * click into any of it. Whatever budget is left over is distributed across
   * cities by weight, so Moscow still feels denser than Kurgan.
   */
  const slots = [];
  CITIES.forEach((city) => city.districts.forEach((d) => slots.push({ city, district: d })));

  const weightSum = CITIES.reduce((s, c) => s + c.weight, 0);
  const remaining = Math.max(0, TARGET_LISTINGS - slots.length);
  CITIES.forEach((city) => {
    const extraForCity = Math.round((city.weight / weightSum) * remaining);
    for (let k = 0; k < extraForCity; k++) {
      slots.push({ city, district: city.districts[(k * 3) % city.districts.length] });
    }
  });

  const listings = [];
  let i = 0;
  {
    for (const slot of slots) {
      const { city } = slot;
      i += 1;
      const type = typePool[(i * 7) % typePool.length];
      const [district, districtEn, dMult] = slot.district;
      const isRent = chance(r, i % 4 === 0 ? 0.55 : 0.14);
      const isHouse = type.id === 'house' || type.id === 'townhouse';

      let rooms;
      let area;
      if (type.id === 'studio') { rooms = 0; area = rf(r, 22, 38); }
      else if (type.id === 'room') { rooms = 1; area = rf(r, 12, 22); }
      else if (isHouse) {
        area = rf(r, 90, 260, 0);
        rooms = Math.max(3, Math.min(8, Math.round(area / 42) + ri(r, -1, 1)));
      } else {
        rooms = ri(r, 1, 5);
        area = rf(r, 30 + rooms * 12, 46 + rooms * 26, 0);
      }
      area = +area.toFixed(1);
      const livingArea = +(area * rf(r, 0.5, 0.66, 2)).toFixed(1);
      const kitchenArea = +(area * rf(r, 0.13, 0.22, 2)).toFixed(1);
      const floors = isHouse ? ri(r, 1, 3) : city.pop > 900_000 ? ri(r, 5, 30) : ri(r, 2, 17);
      const floor = isHouse ? null : ri(r, 1, floors);
      const buildYear = type.id === 'newbuild' ? ri(r, 2023, 2027) : ri(r, 1958, 2022);
      const ceiling = rf(r, 2.5, 3.6, 2);
      const wallChoices = isHouse ? WALLS : WALLS.filter((w) => w[0] !== 'wood');
      const [wallsId, wallsRu, wallsEn] = type.id === 'newbuild' ? WALLS[0] : pick(r, wallChoices);
      const ren = type.id === 'newbuild' && buildYear >= 2026 ? RENOVATIONS[4] : pick(r, RENOVATIONS);

      const metro = city.metro.length && !isHouse ? (() => {
        const [name, line] = pick(r, city.metro);
        const minutes = ri(r, 3, 25);
        return { name, line, minutes, mode: minutes > 15 ? 'transport' : 'walk', nameEn: titleCase(translit(name)) };
      })() : null;

      const ageMult = buildYear >= 2023 ? 1.12 : buildYear >= 2010 ? 1.04 : buildYear >= 1990 ? 0.96 : 0.92;
      const floorMult = isHouse ? 1 : floor === 1 ? 0.94 : floor === floors ? 0.97 : 1.02;
      const perM2 = Math.round(city.base * dMult * ren.mult * ageMult * floorMult * rf(r, 0.88, 1.14, 3) / 1000) * 1000;
      let price = Math.round(perM2 * area / 100000) * 100000;
      // Houses sit on cheaper land outside the centre; the city ₽/m² anchor is
      // an apartment figure, so a detached house is discounted hard against it.
      if (isHouse) price = Math.round(price * 0.46 / 100000) * 100000;
      if (type.id === 'room') price = Math.round(price * 0.55 / 100000) * 100000;
      price = Math.max(700_000, price);

      const rentMonthly = Math.max(15000, Math.round((price * rf(r, 0.0028, 0.0042, 5)) / 1000) * 1000);
      const shownPrice = isRent ? rentMonthly : price;
      const roundTo = isRent ? 1000 : 100000;

      const daysOnMarket = ri(r, 1, 145);
      const listedDate = new Date(Date.UTC(2026, 7, 16) - daysOnMarket * 86400000).toISOString().slice(0, 10);

      const changes = daysOnMarket < 14 ? 0 : ri(r, 0, 3);
      const chain = [shownPrice];
      for (let h = 0; h < changes; h++) {
        const wentUp = chance(r, 0.25);
        const cur = chain[0];
        const delta = Math.max(roundTo, Math.round(cur * rf(r, 0.02, 0.08, 3) / roundTo) * roundTo);
        chain.unshift(wentUp ? Math.max(roundTo, cur - delta) : cur + delta);
      }
      const history = chain.map((p, idx) => {
        const ageDays = idx === 0 ? daysOnMarket : Math.round(daysOnMarket * (1 - idx / (changes + 0.4)));
        return {
          date: new Date(Date.UTC(2026, 7, 16) - Math.max(0, ageDays) * 86400000).toISOString().slice(0, 10),
          price: p,
          from: idx === 0 ? null : chain[idx - 1],
          event: idx === 0 ? 'listed' : p < chain[idx - 1] ? 'decrease' : 'increase',
        };
      });

      const featureIds = shuffle(r, FEATURES).slice(0, ri(r, 4, 9));
      if (isHouse) featureIds.push(FEATURES.find((f) => f[0] === 'terrace'));

      // Photos: an exterior (or house) shot, then rooms in a sensible order.
      const ext = isHouse
        ? fromPool(poolOr('house', FALLBACK.house), i * 3)
        : fromPool(poolOr('exterior', FALLBACK.exterior), i * 3);
      const roomOrder = ['living', 'kitchen', 'bedroom', 'bathroom', 'hallway', 'view'];
      const interiors = [];
      roomOrder.forEach((kind, idx) => {
        if (idx >= ri(r, 4, 6)) return;
        const pool = poolOr(kind, FALLBACK.interior);
        if (pool.length) interiors.push(fromPool(pool, i * 5 + idx * 7));
      });
      const plan2 = `/img/plan-${(i % 8) + 1}.svg`;

      const cityAgents = specialists.filter((s) => s.cityId === city.id);
      const specialist = cityAgents.length ? cityAgents[i % cityAgents.length] : specialists[i % specialists.length];

      const estimate = Math.round(shownPrice * rf(r, 0.93, 1.08, 3) / (isRent ? 100 : 100000)) * (isRent ? 100 : 100000);
      const lat = +(city.lat + (r() - 0.5) * city.spread).toFixed(5);
      const lng = +(city.lng + (r() - 0.5) * city.spread * 1.8).toFixed(5);

      const localStreets = (city.streets && !Array.isArray(city.streets) ? city.streets[district] : null)
        || (Array.isArray(city.streets) ? city.streets : Object.values(city.streets || {}).flat());
      const street = pick(r, localStreets && localStreets.length ? localStreets : ['ул. Центральная']);
      const houseNo = `${ri(r, 1, 96)}${chance(r, 0.3) ? `к${ri(r, 1, 4)}` : ''}`;
      const complex = type.id === 'newbuild' ? pick(r, COMPLEXES) : null;

      const l = {
        id: `RL-${10000 + i}`,
        slug: `${translit(city.ru)}-${translit(district)}-${type.id}-${10000 + i}`,
        dealType: isRent ? 'rent' : 'sale',
        status: chance(r, 0.06) ? 'reserved' : 'active',
        source: 'rillow',
        propertyType: type.id, propertyTypeRu: type.ru, propertyTypeEn: type.en,
        complex,
        title: '', titleEn: '',
        price: shownPrice,
        priceOld: chain[0] !== shownPrice ? chain[0] : null,
        perM2: isRent ? null : Math.round(shownPrice / area),
        currency: 'RUB',
        deposit: isRent ? Math.round(rentMonthly * (chance(r, 0.5) ? 1 : 0.5) / 1000) * 1000 : null,
        utilities: Math.round(rf(r, 3.5, 12, 1) * 1000),
        hoaFee: isHouse ? 0 : Math.round(area * rf(r, 45, 120, 0) / 100) * 100,
        rooms, area, livingArea, kitchenArea,
        landArea: isHouse ? rf(r, 4, 30, 1) : null,
        floor, floors, ceiling, buildYear,
        walls: wallsId, wallsRu, wallsEn,
        renovation: ren.id, renovationRu: ren.ru, renovationEn: ren.en,
        bathrooms: rooms >= 3 ? ri(r, 1, 3) : 1,
        bathType: chance(r, 0.55) ? 'separate' : 'combined',
        city: city.ru, cityEn: city.en, cityId: city.id,
        district, districtEn,
        street, houseNo,
        address: `${city.ru}, ${street}, ${houseNo}`,
        addressEn: `${city.en}, ${titleCase(translit(street))}, ${houseNo}`,
        metro, lat, lng,
        photos: [ext, ...interiors],
        plan: plan2,
        features: featureIds.map((f) => f[0]),
        specialistId: specialist.id,
        listedDate, daysOnMarket,
        views: ri(r, 120, 9800),
        saves: ri(r, 3, 420),
        priceHistory: history,
        rillowEstimate: estimate,
        transparency: {
          docsVerified: chance(r, 0.86),
          ownerType: pick(r, ['owner', 'owner', 'owner', 'developer', 'agency']),
          ownersCount: ri(r, 1, 3),
          ownedSince: ri(r, 1998, 2024),
          encumbrances: chance(r, 0.12) ? pick(r, ['mortgage', 'minor_share']) : null,
          registeredPeople: ri(r, 0, 4),
          alternativeDeal: chance(r, 0.22),
          cadastralNumber: `${ri(r, 50, 78)}:${ri(r, 10, 99)}:${ri(r, 1000000, 9999999)}:${ri(r, 100, 9999)}`,
          lastCheck: new Date(Date.UTC(2026, 7, 16) - ri(r, 1, 30) * 86400000).toISOString().slice(0, 10),
          priceVsDistrict: 0,
          showingsLast30: ri(r, 0, 34),
          offersLast30: ri(r, 0, 6),
        },
        score: 0,
      };

      const areaRu = ruNum(l.area);
      const selfNaming = l.propertyType === 'studio' || l.propertyType === 'room';
      const headRu = selfNaming ? l.propertyTypeRu
        : `${l.rooms === 0 ? 'Студия' : `${l.rooms}-комн.`} ${l.propertyTypeRu.toLowerCase()}`;
      const headEn = selfNaming ? l.propertyTypeEn
        : `${l.rooms === 0 ? 'Studio' : `${l.rooms}-room`} ${l.propertyTypeEn.toLowerCase()}`;
      l.title = l.complex
        ? `${selfNaming ? l.propertyTypeRu : `${l.rooms}-комн.`}, ${areaRu} м² · ЖК ${l.complex}`
        : `${headRu}, ${areaRu} м²`;
      l.titleEn = l.complex
        ? `${selfNaming ? l.propertyTypeEn : `${l.rooms}-room`}, ${l.area} m² · ${l.complex}`
        : `${headEn}, ${l.area} m²`;
      l.description = describeRu(l);
      l.descriptionEn = describeEn(l);
      listings.push(l);
    }
  }

  // District price benchmark — the honesty signal on every sale card.
  const buckets = {};
  listings.forEach((l) => {
    if (l.dealType !== 'sale') return;
    (buckets[`${l.cityId}|${l.district}`] ||= []).push(l.perM2);
  });
  listings.forEach((l) => {
    if (l.dealType !== 'sale') return;
    const arr = buckets[`${l.cityId}|${l.district}`];
    const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
    l.transparency.priceVsDistrict = +(((l.perM2 - avg) / avg) * 100).toFixed(1);
    l.transparency.districtAvgPerM2 = Math.round(avg);
    l.transparency.districtSample = arr.length;
  });
  listings.forEach((l) => {
    const t = l.transparency;
    let s = 50;
    if (t.docsVerified) s += 14;
    if (!t.encumbrances) s += 8;
    if (t.ownerType === 'owner') s += 6;
    if (!t.alternativeDeal) s += 5;
    if (l.dealType === 'sale' && t.priceVsDistrict < 0) s += Math.min(12, Math.abs(t.priceVsDistrict));
    if (l.daysOnMarket < 21) s += 5;
    l.score = Math.max(1, Math.min(99, Math.round(s)));
  });
  return listings;
}

/* --------------------------------------------------------------------- journal */
const ARTICLES = JSON.parse(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'articles.source.json'), 'utf8'));

/* ------------------------------------------------------------------------ main */
const specialists = buildSpecialists();
const listings = buildListings(specialists);

writeFileSync(resolve(OUT, 'specialists.json'), JSON.stringify(specialists, null, 1));
writeFileSync(resolve(OUT, 'listings.json'), JSON.stringify(listings, null, 1));
writeFileSync(resolve(OUT, 'articles.json'), JSON.stringify(ARTICLES, null, 1));
writeFileSync(resolve(OUT, 'geo.json'), JSON.stringify(
  CITIES.map(({ id, ru, en, lat, lng, pop, official, districts, metro }) => ({
    id, ru, en, lat, lng, pop, officialDistricts: official,
    districts: districts.map(([r2, e]) => ({ ru: r2, en: e })),
    metro: metro.map(([n, line]) => ({ name: n, line })),
  })), null, 1));

const sale = listings.filter((l) => l.dealType === 'sale').length;
const withPhotos = listings.filter((l) => l.photos[0].includes('/photos/')).length;
console.log(`cities: ${CITIES.length}, districts: ${CITIES.reduce((s, c) => s + c.districts.length, 0)}`);
console.log(`listings: ${listings.length} (sale ${sale} / rent ${listings.length - sale}), ${withPhotos} with real photos`);
console.log(`specialists: ${specialists.length}, articles: ${ARTICLES.length}`);
