import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ListingCard from '../components/ListingCard';
import FilterPanel from '../components/FilterPanel';
import MapView from '../components/MapView';
import {
  IcArrowLeft, IcArrowRight, IcCheck, IcClose, IcHeart, IcList, IcMap, IcSearch, IcSliders,
} from '../components/Icons';
import { useI18n } from '../i18n';
import { useStore } from '../lib/store';
import {
  DEFAULT_FILTERS, SORTS, activeFilterCount, filtersFromParams, geo, listings,
  paramsFromFilters, search,
} from '../lib/filters';
import { num } from '../lib/format';

const PER_PAGE = 24;

export default function Search() {
  const { t, lang } = useI18n();
  const { saveSearch, notify, listingsVersion } = useStore();
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => filtersFromParams(params), [params]);

  const [showFilters, setShowFilters] = useState(false);
  const [view, setView] = useState('split'); // split | list | map
  const [hoverId, setHoverId] = useState(null);
  const [q, setQ] = useState(filters.q);
  const [bounds, setBounds] = useState(null);
  const [areaLock, setAreaLock] = useState(null);
  const listRef = useRef(null);

  useEffect(() => setQ(filters.q), [filters.q]);

  const results = useMemo(() => search(filters), [filters, listingsVersion]);
  const inBounds = useMemo(() => {
    if (!areaLock) return results;
    return results.filter((l) => l.lat <= areaLock.north && l.lat >= areaLock.south
      && l.lng <= areaLock.east && l.lng >= areaLock.west);
  }, [results, areaLock]);

  // Stable identity: a fresh array every render would re-create every Leaflet
  // marker and icon on each keystroke.
  const mapItems = useMemo(() => inBounds.slice(0, 300), [inBounds]);

  const totalPages = Math.max(1, Math.ceil(inBounds.length / PER_PAGE));
  const page = Math.min(filters.page, totalPages);
  const pageItems = inBounds.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const activeCount = activeFilterCount(filters);

  const update = (patch) => {
    const next = { ...filters, ...patch };
    setParams(paramsFromFilters(next), { replace: false });
  };
  const setPage = (p) => {
    update({ page: p });
    listRef.current?.scrollTo?.({ top: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submitQ = (e) => {
    e.preventDefault();
    update({ q: q.trim(), page: 1 });
  };

  const doSaveSearch = () => {
    const label = describeSearch(filters, lang, t);
    saveSearch({ label, query: paramsFromFilters(filters).toString(), count: results.length, date: new Date().toISOString() });
    notify(t('search.searchSaved'));
  };

  const cityName = (id) => {
    const c = geo.find((x) => x.id === id);
    return c ? (lang === 'en' ? c.en : c.ru) : '';
  };

  const heading = filters.city
    ? `${filters.deal === 'rent' ? t('filter.rent') : t('filter.sale')} · ${cityName(filters.city)}`
    : filters.deal === 'rent' ? t('rent.title') : t('nav.buy');

  return (
    <div className="flex min-h-[calc(100vh-64px)] flex-col">
      {/* ------------------------------------------------------- control bar */}
      <div className="sticky top-16 z-[500] border-b border-ink-line bg-white">
        <div className="container-r flex flex-wrap items-center gap-2 py-3">
          <form onSubmit={submitQ} className="relative min-w-0 flex-1 sm:max-w-md">
            <IcSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-mute" width={18} height={18} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('search.placeholder')}
              aria-label={t('search.placeholder')}
              className="field h-10 py-0 pl-9 pr-9 text-[14.5px]"
            />
            {q && (
              <button
                type="button"
                onClick={() => { setQ(''); update({ q: '', page: 1 }); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-mute hover:bg-ink-bg"
                aria-label={t('cta.reset')}
              >
                <IcClose width={15} height={15} />
              </button>
            )}
          </form>

          <div className="flex rounded-xl2 border border-ink-line p-0.5">
            {['sale', 'rent'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => update({ deal: d, priceMin: '', priceMax: '', page: 1 })}
                className={`rounded-lg px-3 py-1.5 text-[13.5px] font-bold transition ${
                  filters.deal === d ? 'bg-brand-600 text-white' : 'text-ink-soft hover:bg-ink-bg'}`}
              >
                {t(d === 'sale' ? 'filter.sale' : 'filter.rent')}
              </button>
            ))}
          </div>

          <button type="button" onClick={() => setShowFilters(true)} className="btn-ghost btn-sm relative">
            <IcSliders width={16} height={16} />
            {t('search.filters')}
            {activeCount > 0 && (
              <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-brand-600 px-1 text-[11px] font-bold text-white">
                {activeCount}
              </span>
            )}
          </button>

          <select
            value={filters.sort}
            onChange={(e) => update({ sort: e.target.value, page: 1 })}
            className="h-9 rounded-lg border border-ink-line bg-white px-2.5 text-[13.5px] font-medium text-ink-soft outline-none"
            aria-label={t('search.sort')}
          >
            {SORTS.map((s) => <option key={s} value={s}>{t(`sort.${s}`)}</option>)}
          </select>

          <button type="button" onClick={doSaveSearch} className="btn-ghost btn-sm hidden sm:inline-flex">
            <IcHeart width={16} height={16} />
            <span className="hidden lg:inline">{t('search.saveSearch')}</span>
          </button>

          <div className="ml-auto hidden rounded-xl2 border border-ink-line p-0.5 lg:flex">
            {[['split', IcMap, t('search.both')], ['list', IcList, t('search.list')], ['map', IcMap, t('search.map')]].map(([id, Icon, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                title={label}
                className={`rounded-lg px-2.5 py-1.5 transition ${view === id ? 'bg-ink text-white' : 'text-ink-soft hover:bg-ink-bg'}`}
                aria-pressed={view === id}
              >
                <Icon width={16} height={16} />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setView(view === 'map' ? 'list' : 'map')}
            className="btn-ghost btn-sm ml-auto lg:hidden"
          >
            {view === 'map' ? <IcList width={16} height={16} /> : <IcMap width={16} height={16} />}
            {view === 'map' ? t('search.list') : t('search.map')}
          </button>
        </div>

        {activeCount > 0 && (
          <div className="container-r no-scrollbar flex gap-2 overflow-x-auto pb-3">
            <ActiveChips filters={filters} onChange={update} />
            <button
              type="button"
              onClick={() => setParams(paramsFromFilters({ ...DEFAULT_FILTERS, deal: filters.deal }))}
              className="chip shrink-0 text-brand-700"
            >
              {t('cta.reset')}
            </button>
          </div>
        )}
      </div>

      {/* --------------------------------------------------------- content */}
      <div className={`flex min-h-0 flex-1 ${view === 'split' ? 'lg:h-[calc(100vh-124px)]' : ''}`}>
        {view !== 'map' && (
          <div
            ref={listRef}
            className={`min-w-0 flex-1 ${view === 'split' ? 'lg:overflow-y-auto' : ''}`}
          >
            <div className={view === 'split' ? 'px-4 py-5 sm:px-6' : 'container-r py-5'}>
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h1 className="text-[20px] font-extrabold sm:text-[24px]">
                  {heading}
                  <span className="ml-2 text-[15px] font-medium text-ink-mute">
                    {num(inBounds.length)} {t('search.results')}
                  </span>
                </h1>
                {areaLock && (
                  <button type="button" onClick={() => setAreaLock(null)} className="chip chip-on">
                    <IcClose width={13} height={13} />{t('search.drawArea')}
                  </button>
                )}
              </div>

              {pageItems.length === 0 ? (
                <div className="rounded-2xl bg-ink-bg/70 px-6 py-16 text-center">
                  <p className="text-[19px] font-extrabold">{t('search.noResults')}</p>
                  <p className="mx-auto mt-2 max-w-md text-[14.5px] text-ink-mute">{t('search.noResultsHint')}</p>
                  <button
                    type="button"
                    onClick={() => setParams(paramsFromFilters({ ...DEFAULT_FILTERS, deal: filters.deal }))}
                    className="btn-primary mt-6"
                  >
                    {t('cta.reset')}
                  </button>
                </div>
              ) : (
                <div className={`grid gap-5 ${
                  view === 'split'
                    ? 'sm:grid-cols-2 2xl:grid-cols-3'
                    : 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'}`}
                >
                  {pageItems.map((l) => (
                    <ListingCard key={l.id} l={l} onHover={setHoverId} active={hoverId === l.id} />
                  ))}
                </div>
              )}

              {totalPages > 1 && (
                <Pagination page={page} totalPages={totalPages} onChange={setPage} />
              )}
            </div>
          </div>
        )}

        {view !== 'list' && (
          <div className={`relative ${
            view === 'map'
              ? 'h-[calc(100vh-124px)] w-full'
              : 'sticky top-[124px] hidden h-[calc(100vh-124px)] w-[46%] max-w-[720px] shrink-0 border-l border-ink-line lg:block'}`}
          >
            <MapView
              items={mapItems}
              activeId={hoverId}
              onHover={setHoverId}
              onBoundsChange={setBounds}
              fitKey={`${filters.city}|${filters.deal}|${inBounds.length}|${areaLock ? 'lock' : ''}`}
            />
            {bounds && (
              <button
                type="button"
                onClick={() => setAreaLock(areaLock ? null : bounds)}
                className="absolute left-1/2 top-3 z-[500] -translate-x-1/2 rounded-full bg-white px-4 py-2 text-[13.5px] font-bold shadow-pop transition hover:bg-ink-bg"
              >
                {areaLock ? <><IcCheck width={15} height={15} className="mr-1 inline" />{t('cta.reset')}</> : t('search.drawArea')}
              </button>
            )}
          </div>
        )}
      </div>

      {/* ---------------------------------------------------- filter drawer */}
      {showFilters && (
        <div className="fixed inset-0 z-[1500]">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => setShowFilters(false)} />
          <div className="absolute inset-y-0 left-0 w-full max-w-md animate-pop-in shadow-pop">
            <FilterPanel
              filters={filters}
              resultCount={results.length}
              onChange={(f) => setParams(paramsFromFilters(f))}
              onReset={(f) => setParams(paramsFromFilters(f))}
              onClose={() => setShowFilters(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function Pagination({ page, totalPages, onChange }) {
  const { t } = useI18n();
  const nums = [];
  const from = Math.max(1, page - 2);
  const to = Math.min(totalPages, from + 4);
  for (let i = from; i <= to; i++) nums.push(i);

  return (
    <nav className="mt-8 flex items-center justify-center gap-1.5" aria-label={t('common.page')}>
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        className="btn-ghost btn-sm disabled:opacity-40"
        aria-label={t('cta.back')}
      >
        <IcArrowLeft width={16} height={16} />
      </button>
      {from > 1 && <span className="px-1 text-ink-mute">…</span>}
      {nums.map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          aria-current={n === page ? 'page' : undefined}
          className={`h-9 min-w-9 rounded-lg px-3 text-[14px] font-bold transition ${
            n === page ? 'bg-ink text-white' : 'text-ink-soft hover:bg-ink-bg'}`}
        >
          {n}
        </button>
      ))}
      {to < totalPages && <span className="px-1 text-ink-mute">…</span>}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page === totalPages}
        className="btn-ghost btn-sm disabled:opacity-40"
        aria-label={t('cta.more')}
      >
        <IcArrowRight width={16} height={16} />
      </button>
    </nav>
  );
}

function ActiveChips({ filters, onChange }) {
  const { t, lang } = useI18n();
  const chips = [];
  const push = (label, patch) => chips.push({ label, patch });

  if (filters.city) {
    const c = geo.find((x) => x.id === filters.city);
    push(lang === 'en' ? c?.en : c?.ru, { city: '', districts: [] });
  }
  filters.districts.forEach((d) => push(d, { districts: filters.districts.filter((x) => x !== d) }));
  filters.rooms.forEach((r) => push(r === 0 ? t('filter.studio') : `${r === 5 ? '5+' : r} ${t('filter.rooms')}`,
    { rooms: filters.rooms.filter((x) => x !== r) }));
  filters.types.forEach((ty) => push(ty, { types: filters.types.filter((x) => x !== ty) }));
  if (filters.priceMin) push(`${t('common.from')} ${Number(filters.priceMin).toLocaleString('ru-RU')} ₽`, { priceMin: '' });
  if (filters.priceMax) push(`${t('common.to')} ${Number(filters.priceMax).toLocaleString('ru-RU')} ₽`, { priceMax: '' });
  if (filters.areaMin) push(`${t('common.from')} ${filters.areaMin} м²`, { areaMin: '' });
  if (filters.areaMax) push(`${t('common.to')} ${filters.areaMax} м²`, { areaMax: '' });
  if (filters.metroMax) push(`≤ ${filters.metroMax} ${t('common.min')}`, { metroMax: '' });
  if (filters.yearMin) push(`${t('common.from')} ${filters.yearMin}`, { yearMin: '' });
  if (filters.notFirstFloor) push(t('filter.floorNotFirst'), { notFirstFloor: false });
  if (filters.notLastFloor) push(t('filter.floorNotLast'), { notLastFloor: false });
  if (filters.verifiedOnly) push(t('filter.verifiedOnly'), { verifiedOnly: false });
  if (filters.noEncumbrance) push(t('filter.noEncumbrance'), { noEncumbrance: false });
  if (filters.belowMarket) push(t('filter.belowMarket'), { belowMarket: false });
  filters.features.forEach((ft) => push(ft, { features: filters.features.filter((x) => x !== ft) }));
  filters.renovations.forEach((rv) => push(rv, { renovations: filters.renovations.filter((x) => x !== rv) }));

  return chips.map((c, i) => (
    <button
      key={`${c.label}-${i}`}
      type="button"
      onClick={() => onChange({ ...c.patch, page: 1 })}
      className="chip chip-on shrink-0"
    >
      {c.label}
      <IcClose width={13} height={13} />
    </button>
  ));
}

function describeSearch(f, lang, t) {
  const bits = [];
  bits.push(f.deal === 'rent' ? t('filter.rent') : t('filter.sale'));
  if (f.city) {
    const c = geo.find((x) => x.id === f.city);
    if (c) bits.push(lang === 'en' ? c.en : c.ru);
  }
  if (f.districts.length) bits.push(f.districts.join(', '));
  if (f.rooms.length) bits.push(`${f.rooms.map((r) => (r === 0 ? t('filter.studio') : r)).join('/')} ${t('filter.rooms').toLowerCase()}`);
  if (f.priceMax) bits.push(`${t('common.to')} ${Number(f.priceMax).toLocaleString('ru-RU')} ₽`);
  if (f.q) bits.push(`“${f.q}”`);
  return bits.join(' · ') || t('nav.buy');
}
