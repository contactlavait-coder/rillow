import { useState } from 'react';
import { Link } from 'react-router-dom';
import ListingCard from '../components/ListingCard';
import { IcCalendar, IcClose, IcHeart, IcSearch, IcUser, IcVideo } from '../components/Icons';
import { useI18n } from '../i18n';
import { useStore } from '../lib/store';
import { byId, specById } from '../lib/filters';
import { dateShort, money } from '../lib/format';

function Empty({ title, hint, cta }) {
  return (
    <div className="rounded-2xl bg-ink-bg/70 px-6 py-16 text-center">
      <p className="text-[19px] font-extrabold">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-[14.5px] text-ink-mute">{hint}</p>
      {cta}
    </div>
  );
}

export default function Saved() {
  const { t, lang } = useI18n();
  const { saved, searches, removeSearch, bookings, removeBooking, recent } = useStore();
  const [tab, setTab] = useState(
    typeof window !== 'undefined' && window.location.hash === '#bookings' ? 'bookings' : 'homes',
  );

  const homes = saved.map((id) => byId.get(id)).filter(Boolean);
  const recentItems = recent.map((id) => byId.get(id)).filter(Boolean).filter((l) => !saved.includes(l.id));

  const tabs = [
    ['homes', t('saved.homes'), homes.length],
    ['searches', t('saved.searches'), searches.length],
    ['bookings', t('saved.bookings'), bookings.length],
  ];

  return (
    <div className="container-r py-10 pb-20">
      <h1 className="text-[30px] font-extrabold tracking-[-0.03em] sm:text-[38px]">{t('saved.title')}</h1>

      <div className="mt-6 flex gap-1 border-b border-ink-line">
        {tabs.map(([id, label, n]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`relative px-4 py-3 text-[15px] font-bold transition ${
              tab === id ? 'text-brand-700' : 'text-ink-mute hover:text-ink'}`}
          >
            {label}
            {n > 0 && <span className="ml-1.5 text-[13px] font-semibold text-ink-mute">{n}</span>}
            {tab === id && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand-600" />}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tab === 'homes' && (
          homes.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {homes.map((l) => <ListingCard key={l.id} l={l} />)}
            </div>
          ) : (
            <Empty
              title={t('saved.empty')}
              hint={t('saved.emptyHomes')}
              cta={<Link to="/search" className="btn-primary mt-6"><IcSearch width={17} height={17} />{t('nav.buy')}</Link>}
            />
          )
        )}

        {tab === 'searches' && (
          searches.length ? (
            <ul className="space-y-3">
              {searches.map((s) => (
                <li key={s.id} className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-ink-line">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl2 bg-brand-50 text-brand-600">
                    <IcSearch width={19} height={19} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-bold">{s.label}</p>
                    <p className="text-[12.5px] text-ink-mute">
                      {dateShort(s.date, lang)} · {s.count} {t('search.results')}
                    </p>
                  </div>
                  <Link to={`/search?${s.query}`} className="btn-ghost btn-sm shrink-0">{t('saved.open')}</Link>
                  <button
                    type="button"
                    onClick={() => removeSearch(s.id)}
                    className="shrink-0 rounded-lg p-2 text-ink-mute hover:bg-ink-bg hover:text-ink"
                    aria-label={t('saved.remove')}
                  >
                    <IcClose width={16} height={16} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty
              title={t('saved.empty')}
              hint={t('saved.emptySearches')}
              cta={<Link to="/search" className="btn-primary mt-6">{t('search.button')}</Link>}
            />
          )
        )}

        {tab === 'bookings' && (
          bookings.length ? (
            <ul className="space-y-3">
              {bookings.map((b) => {
                const spec = b.specialistId ? specById.get(b.specialistId) : null;
                return (
                  <li key={b.id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-ink-line">
                    {b.listingPhoto
                      ? <img src={b.listingPhoto} alt="" className="h-16 w-20 shrink-0 rounded-lg object-cover" />
                      : (
                        <span className="grid h-16 w-20 shrink-0 place-items-center rounded-lg bg-ink-bg text-ink-mute">
                          <IcUser width={22} height={22} />
                        </span>
                      )}
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-[15px] font-bold">
                        {b.mode === 'online' ? <IcVideo width={16} height={16} className="text-brand-600" /> : <IcCalendar width={16} height={16} className="text-brand-600" />}
                        {dateShort(b.date, lang)}, {b.time}
                      </p>
                      <p className="truncate text-[13.5px] text-ink-soft">
                        {b.listingTitle || (lang === 'en' ? 'Consultation' : 'Консультация')}
                        {b.price ? ` · ${money(b.price)}` : ''}
                      </p>
                      <p className="truncate text-[12.5px] text-ink-mute">
                        {b.listingAddress || ''}
                        {spec ? ` · ${spec.name}` : ''}
                      </p>
                    </div>
                    {b.listingSlug && (
                      <Link to={`/listing/${b.listingSlug}`} className="btn-ghost btn-sm shrink-0">{t('saved.open')}</Link>
                    )}
                    <button
                      type="button"
                      onClick={() => removeBooking(b.id)}
                      className="shrink-0 rounded-lg p-2 text-ink-mute hover:bg-ink-bg hover:text-ink"
                      aria-label={t('saved.remove')}
                    >
                      <IcClose width={16} height={16} />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty
              title={t('saved.empty')}
              hint={t('saved.emptyBookings')}
              cta={<Link to="/search" className="btn-primary mt-6"><IcHeart width={17} height={17} />{t('cta.book')}</Link>}
            />
          )
        )}
      </div>

      {recentItems.length > 0 && (
        <section className="mt-16">
          <h2 className="sec-title">{lang === 'en' ? 'Recently viewed' : 'Вы недавно смотрели'}</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recentItems.slice(0, 4).map((l) => <ListingCard key={l.id} l={l} compact />)}
          </div>
        </section>
      )}
    </div>
  );
}
