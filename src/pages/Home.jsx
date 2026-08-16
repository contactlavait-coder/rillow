import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ListingCard from '../components/ListingCard';
import { LogoMark } from '../components/Logo';
import {
  IcArrowRight, IcCalc, IcCheck, IcClock, IcDoc, IcSearch, IcShield, IcSpark, IcStar, IcTrendDown, IcUser,
} from '../components/Icons';
import { useI18n } from '../i18n';
import { cityCounts, geo, listings, search, specialists } from '../lib/filters';
import articles from '../data/articles.json';
import { dateShort, money, num } from '../lib/format';

const SUGGEST_LIMIT = 6;
const norm = (s) => (s || '').toLowerCase().replace(/ё/g, 'е').trim();

export default function Home() {
  const { t, lang, f } = useI18n();
  const nav = useNavigate();
  const [deal, setDeal] = useState('sale');
  const [q, setQ] = useState('');
  const [focus, setFocus] = useState(false);

  const counts = useMemo(() => cityCounts(deal), [deal]);

  const featured = useMemo(
    () => search({ ...emptyFilters(), deal: 'sale', sort: 'relevance' }).slice(0, 8),
    [],
  );
  const rentals = useMemo(
    () => search({ ...emptyFilters(), deal: 'rent', sort: 'newest' }).slice(0, 4),
    [],
  );

  const places = useMemo(() => {
    const m = new Map();
    listings.forEach((l) => {
      const k = `${l.cityId}|${l.district}`;
      if (!m.has(k)) m.set(k, { cityId: l.cityId, city: l.city, cityEn: l.cityEn, ru: l.district, en: l.districtEn, n: 0 });
      m.get(k).n += 1;
    });
    return [...m.values()].sort((a, b) => b.n - a.n);
  }, []);

  const matches = q.trim()
    ? places.filter((p) => norm(lang === 'en' ? p.en : p.ru).includes(norm(q))
      || norm(lang === 'en' ? p.cityEn : p.city).includes(norm(q))).slice(0, SUGGEST_LIMIT)
    : [];

  const submit = (e) => {
    e.preventDefault();
    if (deal === 'sell') { nav('/sell'); return; }
    const p = new URLSearchParams({ deal });
    if (q.trim()) p.set('q', q.trim());
    nav(`/search?${p.toString()}`);
  };

  const stats = [
    [num(listings.length), t('home.stat1')],
    [num(specialists.length), t('home.stat2')],
    [`~${Math.round(specialists.reduce((s, x) => s + x.responseMin, 0) / specialists.length)} ${t('book.min')}`, t('home.stat3')],
    [(specialists.reduce((s, x) => s + x.rating, 0) / specialists.length).toFixed(2).replace('.', ','), t('home.stat4')],
  ];

  const props = [
    [IcUser, t('home.valueProp1'), t('home.valueProp1Text')],
    [IcTrendDown, t('home.valueProp2'), t('home.valueProp2Text')],
    [IcShield, t('home.valueProp3'), t('home.valueProp3Text')],
    [IcCalc, t('home.valueProp4'), t('home.valueProp4Text')],
  ];

  const steps = [
    [t('home.step1'), t('home.step1Text')],
    [t('home.step2'), t('home.step2Text')],
    [t('home.step3'), t('home.step3Text')],
    [t('home.step4'), t('home.step4Text')],
  ];

  return (
    <>
      {/* ------------------------------------------------------------ hero */}
      <section className="relative overflow-hidden bg-ink">
        <div className="absolute inset-0">
          <img src="/img/ext-7.svg" alt="" className="h-full w-full object-cover opacity-45" />
          <div className="absolute inset-0 bg-gradient-to-br from-ink via-ink/85 to-brand-900/70" />
        </div>

        <div className="container-r relative py-16 sm:py-24 lg:py-28">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[12.5px] font-semibold text-white ring-1 ring-white/20 backdrop-blur">
            <IcSpark width={15} height={15} className="text-brand-300" />
            {t('spec.salary')}
          </span>

          <h1 className="mt-5 max-w-3xl text-[36px] font-extrabold leading-[1.05] tracking-[-0.035em] text-white sm:text-[54px] lg:text-[62px]">
            {t('home.heroTitle')}
          </h1>
          <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-white/75 sm:text-[19px]">
            {t('home.heroSub')}
          </p>

          <div className="mt-8 max-w-2xl">
            <div className="flex gap-1 rounded-t-2xl bg-white/10 p-1 backdrop-blur w-fit">
              {[['sale', t('home.buy')], ['rent', t('home.rent')], ['sell', t('home.sell')]].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDeal(id)}
                  className={`rounded-xl2 px-5 py-2 text-[14.5px] font-bold transition ${
                    deal === id ? 'bg-white text-ink' : 'text-white/80 hover:text-white'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={submit} className="relative">
              <div className="flex flex-col gap-2 rounded-2xl rounded-tl-none bg-white p-2 shadow-pop sm:flex-row">
                <div className="relative flex-1">
                  <IcSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-mute" width={20} height={20} />
                  <input
                    value={q}
                    onChange={(e) => { setQ(e.target.value); setFocus(true); }}
                    onFocus={() => setFocus(true)}
                    onBlur={() => setTimeout(() => setFocus(false), 140)}
                    placeholder={deal === 'sell'
                      ? (lang === 'en' ? 'Your address' : 'Адрес вашей квартиры')
                      : t('search.placeholder')}
                    className="h-12 w-full rounded-xl2 border-0 bg-transparent pl-11 pr-3 text-[16px] outline-none placeholder:text-ink-mute"
                    aria-label={t('search.placeholder')}
                  />
                </div>
                <button type="submit" className="btn-primary h-12 px-7 text-[16px]">
                  {deal === 'sell' ? t('cta.calculate') : t('search.button')}
                </button>
              </div>

              {focus && matches.length > 0 && (
                <ul className="absolute left-0 right-0 top-[68px] z-30 overflow-hidden rounded-xl2 bg-white py-1 shadow-pop">
                  {matches.map((p) => (
                    <li key={`${p.cityId}-${p.ru}`}>
                      <button
                        type="button"
                        onMouseDown={() => nav(`/search?deal=${deal === 'sell' ? 'sale' : deal}&city=${p.cityId}&districts=${encodeURIComponent(p.ru)}`)}
                        className="flex w-full items-center justify-between px-4 py-2.5 text-left text-[15px] hover:bg-ink-bg"
                      >
                        <span>
                          <span className="font-medium">{lang === 'en' ? p.en : p.ru}</span>
                          <span className="text-ink-mute"> · {lang === 'en' ? p.cityEn : p.city}</span>
                        </span>
                        <span className="text-[13px] text-ink-mute">{p.n}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </form>

            <div className="mt-4 flex flex-wrap gap-2">
              {geo.slice(0, 5).map((c) => (
                <Link
                  key={c.id}
                  to={`/search?city=${c.id}&deal=${deal === 'sell' ? 'sale' : deal}`}
                  className="rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-medium text-white/85 ring-1 ring-white/15 backdrop-blur transition hover:bg-white/20"
                >
                  {lang === 'en' ? c.en : c.ru}
                  <span className="ml-1.5 text-white/50">{counts[c.id] || 0}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="relative border-t border-white/10">
          <div className="container-r grid grid-cols-2 gap-6 py-6 sm:grid-cols-4">
            {stats.map(([v, label]) => (
              <div key={label}>
                <p className="text-[24px] font-extrabold leading-none text-white sm:text-[28px]">{v}</p>
                <p className="mt-1.5 text-[12.5px] leading-tight text-white/60">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------- value props */}
      <section className="container-r py-16 sm:py-20">
        <h2 className="sec-title">{t('home.why')}</h2>
        <p className="sec-sub">{t('about.sub')}</p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {props.map(([Icon, title, text]) => (
            <div key={title} className="rounded-2xl bg-white p-5 ring-1 ring-ink-line transition hover:shadow-card">
              <span className="grid h-11 w-11 place-items-center rounded-xl2 bg-brand-50 text-brand-600">
                <Icon width={22} height={22} />
              </span>
              <h3 className="mt-4 text-[17px] font-extrabold">{title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-mute">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* --------------------------------------------------------- featured */}
      <section className="container-r pb-16 sm:pb-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="sec-title">{t('home.featured')}</h2>
            <p className="sec-sub">{t('home.featuredSub')}</p>
          </div>
          <Link to="/search" className="btn-ghost">
            {t('cta.showAll')} <IcArrowRight width={17} height={17} />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((l) => <ListingCard key={l.id} l={l} />)}
        </div>
      </section>

      {/* ------------------------------------------------------- how it works */}
      <section id="how" className="bg-ink-bg/70 py-16 sm:py-20">
        <div className="container-r">
          <h2 className="sec-title">{t('home.how')}</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(([title, text], i) => (
              <div key={title} className="relative rounded-2xl bg-white p-5 ring-1 ring-ink-line">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-[15px] font-extrabold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-4 text-[17px] font-extrabold">{title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-ink-mute">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------- specialists */}
      <section className="container-r py-16 sm:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 className="sec-title">{t('spec.title')}</h2>
            <p className="sec-sub">{t('spec.sub')}</p>
            <ul className="mt-6 space-y-3">
              {[
                lang === 'en' ? 'Fixed salary plus a quality bonus — never a share of the price' : 'Оклад и премия за качество — никогда не процент от цены',
                lang === 'en' ? 'Trained at Rillow Academy: law, mortgage, valuation, building condition' : 'Обучение в Rillow Academy: право, ипотека, оценка, состояние дома',
                lang === 'en' ? 'Required to disclose the downsides of every home they show' : 'Обязаны рассказать о недостатках каждого объекта',
              ].map((line) => (
                <li key={line} className="flex gap-3 text-[15px] text-ink-soft">
                  <IcCheck width={19} height={19} className="mt-0.5 shrink-0 text-brand-600" />
                  {line}
                </li>
              ))}
            </ul>
            <Link to="/specialists" className="btn-dark mt-7">
              {t('cta.showAll')} <IcArrowRight width={17} height={17} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {specialists.slice(0, 4).map((s) => (
              <div key={s.id} className="rounded-2xl bg-white p-4 text-center ring-1 ring-ink-line">
                <img src={s.photo} alt={s.name} loading="lazy" className="mx-auto h-20 w-20 rounded-full bg-ink-bg object-cover" />
                <p className="mt-3 truncate text-[15px] font-bold">{s.name}</p>
                <p className="text-[12.5px] text-ink-mute">{f(s, 'city')}</p>
                <p className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold">
                  <IcStar filled width={14} height={14} className="text-brand-600" />
                  {s.rating.toFixed(2).replace('.', ',')}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- estimate */}
      <section className="container-r pb-16 sm:pb-20">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 to-brand-900 p-8 text-white sm:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <LogoMark size={40} tile={false} color="#fff" />
              <h2 className="mt-5 text-[28px] font-extrabold leading-tight sm:text-[36px]">{t('home.estimateTitle')}</h2>
              <p className="mt-3 max-w-xl text-[16px] text-white/75">{t('home.estimateSub')}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/sell" className="btn bg-white px-6 text-ink hover:bg-white/90">{t('sell.calcTitle')}</Link>
                <Link to="/mortgage" className="btn border border-white/30 px-6 text-white hover:bg-white/10">
                  {t('mortgage.title')}
                </Link>
              </div>
            </div>
            <div className="hidden lg:block">
              <div className="rounded-2xl bg-white/10 p-5 ring-1 ring-white/20 backdrop-blur">
                {[
                  [IcClock, lang === 'en' ? '30 seconds, no phone call' : '30 секунд, без звонка'],
                  [IcDoc, lang === 'en' ? 'Comparable homes shown' : 'Показываем сопоставимые объекты'],
                  [IcShield, lang === 'en' ? 'A range, not one confident number' : 'Интервал, а не одна цифра'],
                ].map(([Icon, label]) => (
                  <p key={label} className="flex items-center gap-3 border-b border-white/15 py-3 text-[14.5px] last:border-0">
                    <Icon width={19} height={19} className="text-brand-200" />{label}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ rentals */}
      <section className="container-r pb-16 sm:pb-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="sec-title">{t('rent.title')}</h2>
            <p className="sec-sub">{t('rent.sub')}</p>
          </div>
          <Link to="/rent" className="btn-ghost">{t('cta.showAll')} <IcArrowRight width={17} height={17} /></Link>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {rentals.map((l) => <ListingCard key={l.id} l={l} />)}
        </div>
      </section>

      {/* ------------------------------------------------------------- cities */}
      <section className="container-r pb-16 sm:pb-20">
        <h2 className="sec-title">{t('home.cities')}</h2>
        <p className="sec-sub">{t('home.citiesSub')}</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {geo.map((c, i) => (
            <Link
              key={c.id}
              to={`/search?city=${c.id}`}
              className="group relative overflow-hidden rounded-2xl ring-1 ring-ink-line"
            >
              <img src={`/img/ext-${(i * 3) % 16 + 1}.svg`} alt="" loading="lazy"
                className="h-36 w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />
              <div className="absolute bottom-0 left-0 p-4 text-white">
                <p className="text-[17px] font-extrabold">{lang === 'en' ? c.en : c.ru}</p>
                <p className="text-[13px] text-white/75">
                  {cityCounts('sale')[c.id] || 0} {t('search.results')}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------ journal */}
      <section className="container-r pb-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="sec-title">{t('home.journal')}</h2>
          <Link to="/journal" className="btn-ghost">{t('journal.all')} <IcArrowRight width={17} height={17} /></Link>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-3">
          {articles.slice(0, 3).map((a) => (
            <Link key={a.id} to={`/journal/${a.slug}`} className="group overflow-hidden rounded-2xl bg-white ring-1 ring-ink-line transition hover:shadow-card">
              <img src={a.cover} alt="" loading="lazy" className="h-44 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
              <div className="p-5">
                <span className="badge bg-brand-50 text-brand-700">{f(a, 'tag')}</span>
                <h3 className="mt-3 text-[17px] font-extrabold leading-snug">{f(a, 'title')}</h3>
                <p className="mt-2 line-clamp-2 text-[14px] text-ink-mute">{f(a, 'lead')}</p>
                <p className="mt-3 text-[12.5px] text-ink-mute">
                  {dateShort(a.date, lang)} · {a.readMin} {t('journal.read')}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}

function emptyFilters() {
  return {
    deal: 'sale', q: '', city: '', districts: [], types: [], rooms: [],
    priceMin: '', priceMax: '', areaMin: '', areaMax: '', yearMin: '', metroMax: '',
    renovations: [], features: [], notFirstFloor: false, notLastFloor: false,
    verifiedOnly: false, noEncumbrance: false, belowMarket: false, sort: 'relevance', page: 1,
  };
}
