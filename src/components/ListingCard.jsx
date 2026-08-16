import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IcArea, IcBed, IcCompare, IcFloor, IcHeart, IcMetro, IcShield, IcTrendDown } from './Icons';
import { useI18n } from '../i18n';
import { useStore } from '../lib/store';
import { area as fmtArea, money, roomsLabel } from '../lib/format';

export function PriceBlock({ l, size = 'md' }) {
  const { t, lang } = useI18n();
  const cls = size === 'lg' ? 'text-[30px] sm:text-[34px]' : 'text-[20px]';
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span className={`${cls} font-extrabold leading-none tracking-[-0.02em] text-ink`}>
        {money(l.price)}
      </span>
      {l.dealType === 'rent' && <span className="text-[14px] font-medium text-ink-mute">{t('card.perMonth')}</span>}
      {l.priceOld && l.priceOld > l.price && (
        <span className="text-[13px] font-medium text-ink-mute line-through">{money(l.priceOld, { compact: true })}</span>
      )}
      {l.perM2 && (
        <span className="text-[13px] text-ink-mute">
          · {money(l.perM2, { currency: false })} {lang === 'en' ? '₽/m²' : '₽/м²'}
        </span>
      )}
    </div>
  );
}

/** Small honesty strip that appears on every card — the product's whole point. */
export function PriceContext({ l, className = '' }) {
  const { t } = useI18n();
  const v = l.transparency?.priceVsDistrict;
  const sample = l.transparency?.districtSample || 0;
  // Below three comparables the "district average" is mostly this listing.
  if (l.dealType !== 'sale' || sample < 3 || v === undefined || v === null || Math.abs(v) < 1) return null;
  const cheaper = v < 0;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11.5px] font-semibold ${
        cheaper ? 'bg-good/10 text-good' : 'bg-warn/10 text-warn'} ${className}`}
    >
      <IcTrendDown width={13} height={13} className={cheaper ? '' : 'rotate-180'} />
      {Math.abs(v).toFixed(1).replace('.', ',')}% {cheaper ? t('card.belowDistrict') : t('card.aboveDistrict')}
    </span>
  );
}

export default function ListingCard({ l, compact = false, onHover, active = false }) {
  const { t, lang, f } = useI18n();
  const { isSaved, toggleSaved, inCompare, toggleCompare, notify } = useStore();
  const [idx, setIdx] = useState(0);
  const savedNow = isSaved(l.id);
  const comparing = inCompare(l.id);
  const photos = l.photos.slice(0, 5);

  const heart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleSaved(l.id);
    notify(added ? t('cta.saved') : t('saved.remove'));
  };
  const cmp = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const res = toggleCompare(l.id);
    notify(res === 'full'
      ? `${t('compare.title')}: ${lang === 'en' ? 'max 4 homes' : 'максимум 4 объекта'}`
      : res === 'added' ? t('compare.added') : t('saved.remove'));
  };

  return (
    <article
      onMouseEnter={() => onHover?.(l.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`group relative overflow-hidden rounded-2xl bg-white ring-1 transition-shadow duration-200 ${
        active ? 'ring-2 ring-brand-600 shadow-pop' : 'ring-ink-line hover:shadow-card'}`}
    >
      <Link to={`/listing/${l.slug}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-ink-bg">
          <img
            src={photos[idx]}
            alt={f(l, 'title')}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />

          {/* Hover strips flick through photos. They must not intercept clicks —
              clicking the photo has to open the listing like the rest of the card. */}
          <div className="pointer-events-none absolute inset-0 hidden sm:flex">
            {photos.map((_, i) => (
              <span
                key={i}
                onMouseEnter={() => setIdx(i)}
                className="pointer-events-auto h-full flex-1"
                aria-hidden="true"
              />
            ))}
          </div>
          <div className="pointer-events-none absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
            {photos.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === idx ? 'w-4 bg-white' : 'w-1.5 bg-white/60'}`} />
            ))}
          </div>

          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {l.status === 'reserved' && <span className="badge bg-ink text-white">{t('card.reserved')}</span>}
            {l.daysOnMarket <= 7 && l.status !== 'reserved' && <span className="badge bg-brand-600 text-white">{t('card.new')}</span>}
            {l.priceOld > l.price && <span className="badge bg-good text-white">{t('card.priceCut')}</span>}
            {l.propertyType === 'newbuild' && <span className="badge bg-white/95 text-ink">{t('nav.newbuild')}</span>}
          </div>

          <div className="absolute right-2.5 top-2.5 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={heart}
              aria-label={savedNow ? t('cta.saved') : t('cta.save')}
              aria-pressed={savedNow}
              className={`grid h-9 w-9 place-items-center rounded-full backdrop-blur transition ${
                savedNow ? 'bg-brand-600 text-white' : 'bg-white/90 text-ink hover:bg-white'}`}
            >
              <IcHeart filled={savedNow} width={18} height={18} />
            </button>
            {!compact && (
              <button
                type="button"
                onClick={cmp}
                aria-label={t('cta.compare')}
                aria-pressed={comparing}
                className={`grid h-9 w-9 place-items-center rounded-full opacity-0 backdrop-blur transition group-hover:opacity-100 focus-visible:opacity-100 ${
                  comparing ? 'bg-ink text-white opacity-100' : 'bg-white/90 text-ink hover:bg-white'}`}
              >
                <IcCompare width={18} height={18} />
              </button>
            )}
          </div>

          {l.transparency.docsVerified && (
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-1 text-[11px] font-bold text-good backdrop-blur">
              <IcShield width={13} height={13} />
              {t('card.verified')}
            </span>
          )}
        </div>

        <div className="p-4">
          <PriceBlock l={l} />

          <p className="mt-2 truncate text-[15px] font-semibold text-ink">{f(l, 'title')}</p>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-soft">
            <span className="inline-flex items-center gap-1"><IcBed width={15} height={15} />{roomsLabel(l.rooms, lang)}</span>
            <span className="inline-flex items-center gap-1"><IcArea width={15} height={15} />{fmtArea(l.area, lang)}</span>
            {l.floor && (
              <span className="inline-flex items-center gap-1">
                <IcFloor width={15} height={15} />{l.floor}/{l.floors}
              </span>
            )}
          </div>

          <p className="mt-2 truncate text-[13.5px] text-ink-mute">{f(l, 'address')}</p>

          {l.metro && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] text-ink-soft">
              <IcMetro width={15} height={15} className="text-brand-600" />
              {f(l.metro, 'name')}
              <span className="text-ink-mute">· {l.metro.minutes} {t('common.min')} {t(l.metro.mode === 'walk' ? 'common.walk' : 'common.transport')}</span>
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink-line pt-3">
            <PriceContext l={l} />
            <span className="ml-auto text-[12px] text-ink-mute">
              {l.daysOnMarket} {t('card.daysOnMarket')}
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}

/** Horizontal variant used inside map popups and the compare tray. */
export function ListingRow({ l }) {
  const { t, lang, f } = useI18n();
  return (
    <Link to={`/listing/${l.slug}`} className="flex gap-3 rounded-xl2 p-2 transition hover:bg-ink-bg">
      <img src={l.photos[0]} alt="" loading="lazy" className="h-16 w-20 shrink-0 rounded-lg object-cover" />
      <div className="min-w-0">
        <p className="truncate text-[15px] font-bold text-ink">
          {money(l.price)}{l.dealType === 'rent' && <span className="text-[12px] font-medium text-ink-mute">{t('card.perMonth')}</span>}
        </p>
        <p className="truncate text-[13px] text-ink-soft">
          {roomsLabel(l.rooms, lang)} · {fmtArea(l.area, lang)}
        </p>
        <p className="truncate text-[12px] text-ink-mute">{f(l, 'address')}</p>
      </div>
    </Link>
  );
}
