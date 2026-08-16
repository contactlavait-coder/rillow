import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Gallery from '../components/Gallery';
import PriceHistory from '../components/PriceHistory';
import TransparencyPanel from '../components/TransparencyPanel';
import SpecialistCard from '../components/SpecialistCard';
import BookShowingModal from '../components/BookShowingModal';
import MapView from '../components/MapView';
import ListingCard, { PriceContext } from '../components/ListingCard';
import {
  IcArea, IcBath, IcBed, IcCalc, IcCheck, IcCompare, IcFloor, IcHeart, IcInfo, IcMetro, IcPin,
  IcPrint, IcShare, IcSpark,
} from '../components/Icons';
import { useI18n } from '../i18n';
import { useStore } from '../lib/store';
import { bySlug, featureLabel, similarTo, specById } from '../lib/filters';
import { monthlyPayment } from '../lib/mortgage';
import { creditsFor } from '../lib/photos';
import { area as fmtArea, dateShort, money, num, roomsLabel } from '../lib/format';

/** CC BY / CC BY-SA require credit where the image is shown, not only on a
 *  separate page — so the byline sits directly under the gallery. */
function PhotoCredits({ sources }) {
  const { t, lang } = useI18n();
  const credits = creditsFor(sources);
  if (!credits.length) return null;
  return (
    <p className="mt-2 text-[11.5px] leading-relaxed text-ink-mute">
      {lang === 'en' ? 'Photos: ' : 'Фото: '}
      {credits.map((c, i) => (
        <span key={c.file}>
          {i > 0 && ', '}
          <a href={c.source} target="_blank" rel="noreferrer noopener" className="hover:text-brand-700">
            {c.author}
          </a>
          {' '}
          <span className="text-ink-line">·</span>{' '}
          {c.licenseUrl
            ? <a href={c.licenseUrl} target="_blank" rel="noreferrer noopener" className="hover:text-brand-700">{c.license}</a>
            : c.license}
        </span>
      ))}
      {' — '}
      <Link to="/credits" className="hover:text-brand-700 underline">{t('credits.link')}</Link>
    </p>
  );
}

function Fact({ label, value }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <div className="border-b border-ink-line py-2.5">
      <dt className="text-[13px] text-ink-mute">{label}</dt>
      <dd className="mt-0.5 text-[14.5px] font-semibold text-ink">{value}</dd>
    </div>
  );
}

export default function Listing() {
  const { slug } = useParams();
  const { t, lang, f } = useI18n();
  const { isSaved, toggleSaved, inCompare, toggleCompare, notify, pushRecent } = useStore();
  const [booking, setBooking] = useState(false);

  const l = bySlug.get(slug);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (l) pushRecent(l.id);
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  const similar = useMemo(() => (l ? similarTo(l, 4) : []), [l]);
  const spec = l ? specById.get(l.specialistId) : null;

  if (!l) {
    return (
      <div className="container-r py-24 text-center">
        <h1 className="text-[26px] font-extrabold">{t('listing.notFound')}</h1>
        <Link to="/search" className="btn-primary mt-6">{t('listing.backToSearch')}</Link>
      </div>
    );
  }

  const savedNow = isSaved(l.id);
  const comparing = inCompare(l.id);
  const estimateLow = Math.round(l.rillowEstimate * 0.94);
  const estimateHigh = Math.round(l.rillowEstimate * 1.06);
  const vsEstimate = ((l.price - l.rillowEstimate) / l.rillowEstimate) * 100;
  const monthly = l.dealType === 'sale' ? monthlyPayment(l.price * 0.8, 17.9, 20) : null;

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: f(l, 'title'), url });
      else { await navigator.clipboard.writeText(url); notify(t('cta.copied')); }
    } catch { /* user dismissed */ }
  };

  return (
    <div className="pb-16">
      {/* breadcrumb */}
      <nav className="container-r flex flex-wrap items-center gap-1.5 py-4 text-[13px] text-ink-mute">
        <Link to="/" className="hover:text-brand-700">Rillow</Link><span>/</span>
        <Link to={`/search?deal=${l.dealType}`} className="hover:text-brand-700">
          {l.dealType === 'rent' ? t('filter.rent') : t('filter.sale')}
        </Link><span>/</span>
        <Link to={`/search?city=${l.cityId}&deal=${l.dealType}`} className="hover:text-brand-700">{f(l, 'city')}</Link><span>/</span>
        <Link to={`/search?city=${l.cityId}&districts=${encodeURIComponent(l.district)}&deal=${l.dealType}`} className="hover:text-brand-700">
          {f(l, 'district')}
        </Link>
        <span className="hidden sm:inline">/</span>
        <span className="hidden truncate text-ink-soft sm:inline">{l.id}</span>
      </nav>

      <div className="container-r">
        <Gallery photos={l.photos} plan={l.plan} title={f(l, 'title')} />
        <PhotoCredits sources={l.photos} />
      </div>

      <div className="container-r mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_368px]">
        {/* ------------------------------------------------------- main col */}
        <main className="min-w-0 space-y-8">
          <header className="print-block">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-[34px] font-extrabold leading-none tracking-[-0.025em] sm:text-[40px]">
                    {money(l.price)}
                  </span>
                  {l.dealType === 'rent' && <span className="text-[16px] font-medium text-ink-mute">{t('card.perMonth')}</span>}
                  {l.priceOld > l.price && (
                    <span className="text-[15px] font-medium text-ink-mute line-through">{money(l.priceOld, { compact: true })}</span>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {l.perM2 && <span className="text-[14px] text-ink-mute">{money(l.perM2, { currency: false })} {lang === 'en' ? '₽/m²' : '₽/м²'}</span>}
                  <PriceContext l={l} />
                  {l.status === 'reserved' && <span className="badge bg-ink text-white">{t('card.reserved')}</span>}
                </div>
              </div>

              <div className="no-print flex gap-2">
                <button
                  type="button"
                  onClick={() => { const a = toggleSaved(l.id); notify(a ? t('cta.saved') : t('saved.remove')); }}
                  className={`btn-ghost btn-sm ${savedNow ? 'border-brand-600 text-brand-700' : ''}`}
                  aria-pressed={savedNow}
                >
                  <IcHeart filled={savedNow} width={16} height={16} />
                  <span className="hidden sm:inline">{savedNow ? t('cta.saved') : t('cta.save')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { const r = toggleCompare(l.id); notify(r === 'full' ? t('compare.title') : r === 'added' ? t('compare.added') : t('saved.remove')); }}
                  className={`btn-ghost btn-sm ${comparing ? 'border-ink text-ink' : ''}`}
                >
                  <IcCompare width={16} height={16} />
                  <span className="hidden sm:inline">{t('cta.compare')}</span>
                </button>
                <button type="button" onClick={share} className="btn-ghost btn-sm">
                  <IcShare width={16} height={16} /><span className="hidden sm:inline">{t('cta.share')}</span>
                </button>
                <button type="button" onClick={() => window.print()} className="btn-ghost btn-sm hidden md:inline-flex">
                  <IcPrint width={16} height={16} />
                </button>
              </div>
            </div>

            <h1 className="mt-4 text-[22px] font-extrabold leading-snug sm:text-[26px]">{f(l, 'title')}</h1>
            <p className="mt-1.5 flex items-center gap-1.5 text-[15px] text-ink-soft">
              <IcPin width={17} height={17} className="text-brand-600" />
              {f(l, 'address')}
            </p>
            {l.metro && (
              <p className="mt-1.5 flex items-center gap-1.5 text-[14.5px] text-ink-soft">
                <IcMetro width={17} height={17} className="text-brand-600" />
                {f(l.metro, 'name')}
                <span className="text-ink-mute">
                  · {l.metro.line} · {l.metro.minutes} {t('common.min')} {t(l.metro.mode === 'walk' ? 'common.walk' : 'common.transport')}
                </span>
              </p>
            )}

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                [IcBed, roomsLabel(l.rooms, lang), t('facts.rooms')],
                [IcArea, fmtArea(l.area, lang), t('facts.area')],
                [IcFloor, l.floor ? `${l.floor}/${l.floors}` : `${l.floors}`, t('facts.floor')],
                [IcBath, `${l.bathrooms} · ${t(l.bathType === 'separate' ? 'facts.separate' : 'facts.combined')}`, t('facts.bath')],
              ].map(([Icon, value, label]) => (
                <div key={label} className="rounded-xl2 bg-ink-bg/70 p-3.5">
                  <Icon width={18} height={18} className="text-ink-mute" />
                  <p className="mt-2 text-[17px] font-extrabold leading-none">{value}</p>
                  <p className="mt-1 text-[12px] text-ink-mute">{label}</p>
                </div>
              ))}
            </div>
          </header>

          <section className="print-block">
            <h2 className="text-[20px] font-extrabold">{t('listing.about')}</h2>
            <p className="mt-3 whitespace-pre-line text-[15.5px] leading-relaxed text-ink-soft">{f(l, 'description')}</p>
          </section>

          <section className="print-block">
            <h2 className="text-[20px] font-extrabold">{t('listing.facts')}</h2>
            <dl className="mt-3 grid gap-x-8 sm:grid-cols-2">
              <Fact label={t('facts.type')} value={f(l, 'propertyType') === l.propertyType ? l.propertyTypeRu : f(l, 'propertyType')} />
              <Fact label={t('facts.area')} value={fmtArea(l.area, lang)} />
              <Fact label={t('facts.living')} value={fmtArea(l.livingArea, lang)} />
              <Fact label={t('facts.kitchen')} value={fmtArea(l.kitchenArea, lang)} />
              <Fact label={t('facts.floor')} value={l.floor ? `${l.floor} ${t('card.floorOf')} ${l.floors}` : `${l.floors}`} />
              <Fact label={t('facts.ceiling')} value={`${String(l.ceiling).replace('.', ',')} ${lang === 'en' ? 'm' : 'м'}`} />
              <Fact label={t('facts.built')} value={l.buildYear} />
              <Fact label={t('facts.walls')} value={f(l, 'walls') === l.walls ? l.wallsRu : f(l, 'walls')} />
              <Fact label={t('facts.renovation')} value={lang === 'en' ? l.renovationEn : l.renovationRu} />
              <Fact label={t('facts.land')} value={l.landArea ? `${String(l.landArea).replace('.', ',')} ${lang === 'en' ? 'sotka' : 'сот.'}` : null} />
              <Fact label={t('facts.complex')} value={l.complex} />
              <Fact label={t('facts.id')} value={l.id} />
              <Fact label={t('facts.listed')} value={dateShort(l.listedDate, lang)} />
              <Fact label={t('listing.hoa')} value={l.hoaFee ? `${money(l.hoaFee)}${lang === 'en' ? '/mo' : '/мес'}` : null} />
              <Fact label={t('listing.utilities')} value={`${money(l.utilities)}${lang === 'en' ? '/mo' : '/мес'}`} />
              <Fact label={t('listing.deposit')} value={l.deposit ? money(l.deposit) : null} />
            </dl>

            {l.features.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {l.features.map((ft) => (
                  <span key={ft} className="inline-flex items-center gap-1.5 rounded-full bg-ink-bg px-3 py-1.5 text-[13px] font-medium text-ink-soft">
                    <IcCheck width={14} height={14} className="text-brand-600" />
                    {featureLabel(ft, lang)}
                  </span>
                ))}
              </div>
            )}
          </section>

          <section className="print-block">
            <h2 className="text-[20px] font-extrabold">{t('listing.history')}</h2>
            <p className="mt-1 text-[14px] text-ink-mute">
              {lang === 'en'
                ? 'Tracked by cadastral number — relisting does not reset the counter.'
                : 'Ведём по кадастровому номеру — повторная публикация не обнуляет счётчик.'}
            </p>
            <PriceHistory listing={l} className="mt-4" />
          </section>

          <section className="print-block">
            <TransparencyPanel l={l} />
          </section>

          <section className="print-block">
            <h2 className="text-[20px] font-extrabold">{t('listing.plan')}</h2>
            <div className="mt-3 overflow-hidden rounded-2xl bg-white ring-1 ring-ink-line">
              <img src={l.plan} alt={t('listing.plan')} className="w-full" />
            </div>
          </section>

          <section className="no-print">
            <h2 className="text-[20px] font-extrabold">{t('listing.location')}</h2>
            <div className="mt-3 h-[340px] overflow-hidden rounded-2xl ring-1 ring-ink-line">
              <MapView
                items={[l]}
                center={[l.lat, l.lng]}
                zoom={14}
                scrollWheelZoom={false}
                showPopups={false}
                activeId={l.id}
              />
            </div>
            <p className="mt-2 flex gap-2 text-[12.5px] text-ink-mute">
              <IcInfo width={14} height={14} className="mt-0.5 shrink-0" />
              {lang === 'en'
                ? 'Approximate position of the building. Exact entrance is confirmed at booking.'
                : 'Примерное положение дома. Точный подъезд подтверждается при записи на показ.'}
            </p>
          </section>

          {l.dealType === 'sale' && (
            <section className="no-print rounded-2xl bg-ink-bg/70 p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-[20px] font-extrabold">
                <IcCalc width={20} height={20} className="text-brand-600" />
                {t('listing.mortgage')}
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl2 bg-white p-4">
                  <p className="text-[12.5px] text-ink-mute">{t('mortgage.monthly')}</p>
                  <p className="mt-1 text-[22px] font-extrabold leading-none">{money(monthly)}</p>
                  <p className="mt-1.5 text-[12px] text-ink-mute">
                    {lang === 'en' ? '20% down · 20 yrs · 17,9%' : '20% взнос · 20 лет · 17,9%'}
                  </p>
                </div>
                <div className="rounded-xl2 bg-white p-4">
                  <p className="text-[12.5px] text-ink-mute">{t('mortgage.down')}</p>
                  <p className="mt-1 text-[22px] font-extrabold leading-none">{money(l.price * 0.2, { compact: true })}</p>
                  <p className="mt-1.5 text-[12px] text-ink-mute">20%</p>
                </div>
                <div className="rounded-xl2 bg-white p-4">
                  <p className="text-[12.5px] text-ink-mute">{t('mortgage.income')}</p>
                  <p className="mt-1 text-[22px] font-extrabold leading-none">{money(monthly / 0.4, { compact: true })}</p>
                  <p className="mt-1.5 text-[12px] text-ink-mute">{lang === 'en' ? 'payment ≤ 40% of income' : 'платёж ≤ 40% дохода'}</p>
                </div>
              </div>
              <Link to={`/mortgage?price=${l.price}`} className="btn-dark mt-4">{t('cta.calculate')}</Link>
            </section>
          )}

          {similar.length > 0 && (
            <section className="no-print">
              <h2 className="text-[20px] font-extrabold">{t('listing.similar')}</h2>
              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                {similar.map((s) => <ListingCard key={s.id} l={s} compact />)}
              </div>
            </section>
          )}
        </main>

        {/* ------------------------------------------------------ sticky col */}
        <aside className="no-print lg:sticky lg:top-24 lg:self-start">
          <div className="space-y-4">
            <div className="rounded-2xl bg-white p-5 ring-1 ring-ink-line">
              <p className="text-[13px] text-ink-mute">
                {l.dealType === 'rent' ? (lang === 'en' ? 'Monthly rent' : 'Аренда в месяц') : (lang === 'en' ? 'Asking price' : 'Цена продажи')}
              </p>
              <p className="mt-1 text-[30px] font-extrabold leading-none">{money(l.price)}</p>

              <button type="button" onClick={() => setBooking(true)} className="btn-primary mt-4 w-full">
                {t('cta.book')}
              </button>
              <p className="mt-2.5 text-center text-[12.5px] leading-snug text-ink-mute">
                {t('book.subtitle')}
              </p>

              <div className="mt-4 border-t border-ink-line pt-4">
                <p className="flex items-center gap-2 text-[13px] font-bold text-ink-soft">
                  <IcSpark width={16} height={16} className="text-brand-600" />
                  {t('listing.estimate')}
                </p>
                <p className="mt-2 text-[20px] font-extrabold leading-none">
                  {money(estimateLow, { compact: true })} — {money(estimateHigh, { compact: true })}
                </p>
                <p className="mt-2 text-[12.5px] text-ink-mute">
                  {Math.abs(vsEstimate) < 1.5
                    ? (lang === 'en' ? 'Asking price is in line with our estimate.' : 'Цена соответствует нашей оценке.')
                    : vsEstimate > 0
                      ? (lang === 'en'
                        ? `Asking price is ${vsEstimate.toFixed(0)}% above the mid estimate.`
                        : `Цена выше средней оценки на ${vsEstimate.toFixed(0)}%.`)
                      : (lang === 'en'
                        ? `Asking price is ${Math.abs(vsEstimate).toFixed(0)}% below the mid estimate.`
                        : `Цена ниже средней оценки на ${Math.abs(vsEstimate).toFixed(0)}%.`)}
                </p>
                <p className="mt-2 text-[11.5px] leading-snug text-ink-mute">{t('listing.estimateNote')}</p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-ink-line pt-4 text-[12.5px]">
                <div>
                  <p className="text-ink-mute">{t('listing.views')}</p>
                  <p className="mt-0.5 text-[15px] font-bold">{num(l.views)}</p>
                </div>
                <div>
                  <p className="text-ink-mute">{t('listing.saves')}</p>
                  <p className="mt-0.5 text-[15px] font-bold">{num(l.saves)}</p>
                </div>
              </div>
            </div>

            {spec && (
              <>
                <p className="px-1 text-[13px] font-bold uppercase tracking-wider text-ink-mute">{t('listing.specialist')}</p>
                <SpecialistCard s={spec} compact onBook={() => setBooking(true)} />
              </>
            )}
          </div>
        </aside>
      </div>

      {/* mobile sticky CTA */}
      <div className="no-print fixed inset-x-0 bottom-0 z-[800] border-t border-ink-line bg-white/97 p-3 backdrop-blur lg:hidden">
        <div className="container-r flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[18px] font-extrabold leading-none">{money(l.price)}</p>
            <p className="truncate text-[12px] text-ink-mute">{f(l, 'title')}</p>
          </div>
          <button type="button" onClick={() => setBooking(true)} className="btn-primary shrink-0">{t('cta.bookShort')}</button>
        </div>
      </div>

      <BookShowingModal listing={l} specialist={spec} open={booking} onClose={() => setBooking(false)} />
    </div>
  );
}
