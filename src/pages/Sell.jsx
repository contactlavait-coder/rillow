import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ListingCard from '../components/ListingCard';
import { IcCheck, IcInfo, IcSpark } from '../components/Icons';
import { useI18n } from '../i18n';
import { PROPERTY_TYPES, RENOVATIONS, comparables, districtStats, geo, listings } from '../lib/filters';
import { money, num } from '../lib/format';

/** Multipliers mirror the ones the dataset was generated with. */
const REN_MULT = { designer: 1.14, euro: 1.06, cosmetic: 1.0, needs: 0.87, shell: 0.82 };
const TYPE_MULT = { apartment: 1, newbuild: 1.06, studio: 0.98, house: 0.74, townhouse: 0.84, room: 0.6 };

export default function Sell() {
  const { t, lang } = useI18n();
  const [form, setForm] = useState({
    city: 'msk', district: '', type: 'apartment', area: 62, rooms: 2,
    floor: 5, floors: 12, year: 2010, renovation: 'euro',
  });
  const [submitted, setSubmitted] = useState(false);

  const districts = useMemo(() => districtStats(form.city), [form.city]);
  const districtRow = districts.find((d) => d.district === form.district) || null;

  const estimate = useMemo(() => {
    const cityAvg = districts.length
      ? Math.round(districts.reduce((s, d) => s + d.avgPerM2 * d.count, 0) / districts.reduce((s, d) => s + d.count, 0))
      : 200000;
    const basePerM2 = districtRow ? districtRow.avgPerM2 : cityAvg;
    const ageMult = form.year >= 2023 ? 1.12 : form.year >= 2010 ? 1.04 : form.year >= 1990 ? 0.96 : 0.92;
    const floorMult = form.floor === 1 ? 0.94 : form.floor >= form.floors ? 0.97 : 1.02;
    const perM2 = basePerM2 * (REN_MULT[form.renovation] || 1) * ageMult * floorMult * (TYPE_MULT[form.type] || 1);
    const mid = Math.round((perM2 * form.area) / 100000) * 100000;
    return { mid, low: Math.round(mid * 0.93), high: Math.round(mid * 1.07), perM2: Math.round(perM2), cityAvg, basePerM2 };
  }, [form, districtRow, districts]);

  const comps = useMemo(
    () => comparables({ cityId: form.city, district: form.district, area: form.area, rooms: form.rooms }, 4),
    [form],
  );

  const set = (patch) => { setForm((p) => ({ ...p, ...patch })); setSubmitted(false); };

  const plan = lang === 'en'
    ? [
      ['Free estimate and a pricing strategy', 'A range, comparables and the honest read on how long it will take.'],
      ['Photos, floor plan and listing copy', 'Shot and written by Rillow, not by you at 11pm on a phone.'],
      ['Document check before publication', 'Title, encumbrances, registered residents, chain risk.'],
      ['Salaried specialists run every viewing', 'They report back what buyers actually said — including the bad parts.'],
      ['Negotiation, contract, settlement, registration', 'One team, one timeline, one fixed price.'],
    ]
    : [
      ['Бесплатная оценка и стратегия цены', 'Диапазон, сопоставимые объекты и честный прогноз срока продажи.'],
      ['Фото, планировка и текст объявления', 'Снимаем и пишем мы, а не вы в 23:00 на телефон.'],
      ['Проверка документов до публикации', 'Собственность, обременения, зарегистрированные, риск альтернативы.'],
      ['Показы проводят специалисты на окладе', 'И передают обратную связь покупателей — включая неприятную.'],
      ['Переговоры, договор, расчёты, регистрация', 'Одна команда, один график, фиксированная цена.'],
    ];

  return (
    <div className="pb-16">
      <section className="border-b border-ink-line bg-ink-bg/60">
        <div className="container-r py-12 sm:py-16">
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-[12.5px] font-bold text-brand-700">
            <IcSpark width={15} height={15} />{t('sell.calcTitle')}
          </span>
          <h1 className="mt-4 max-w-3xl text-[32px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[44px]">
            {t('sell.title')}
          </h1>
          <p className="mt-3 max-w-2xl text-[16px] text-ink-mute sm:text-[18px]">{t('sell.sub')}</p>
        </div>
      </section>

      <section className="container-r -mt-0 py-10">
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          {/* ------------------------------------------------------- form */}
          <div className="rounded-2xl bg-white p-5 ring-1 ring-ink-line sm:p-6">
            <h2 className="text-[20px] font-extrabold">{t('sell.calcTitle')}</h2>
            <p className="mt-1 text-[14px] text-ink-mute">{t('sell.calcSub')}</p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="s-city">{t('filter.city')}</label>
                <select id="s-city" className="field" value={form.city}
                  onChange={(e) => set({ city: e.target.value, district: '' })}>
                  {geo.map((c) => <option key={c.id} value={c.id}>{lang === 'en' ? c.en : c.ru}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="s-district">{t('filter.district')}</label>
                <select id="s-district" className="field" value={form.district} onChange={(e) => set({ district: e.target.value })}>
                  <option value="">{t('filter.any')}</option>
                  {districts.map((d) => <option key={d.district} value={d.district}>{d.district}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="s-type">{t('filter.type')}</label>
                <select id="s-type" className="field" value={form.type} onChange={(e) => set({ type: e.target.value })}>
                  {PROPERTY_TYPES.map((p) => <option key={p.id} value={p.id}>{lang === 'en' ? p.en : p.ru}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="s-rooms">{t('filter.rooms')}</label>
                <select id="s-rooms" className="field" value={form.rooms} onChange={(e) => set({ rooms: Number(e.target.value) })}>
                  {[0, 1, 2, 3, 4, 5, 6].map((r) => (
                    <option key={r} value={r}>{r === 0 ? t('filter.studio') : r}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="s-area">{t('facts.area')}, {lang === 'en' ? 'm²' : 'м²'}</label>
                <input id="s-area" type="number" min="10" max="600" className="field" value={form.area}
                  onChange={(e) => set({ area: Math.max(1, Number(e.target.value) || 0) })} />
              </div>
              <div>
                <label className="label" htmlFor="s-year">{t('facts.built')}</label>
                <input id="s-year" type="number" min="1900" max="2028" className="field" value={form.year}
                  onChange={(e) => set({ year: Number(e.target.value) || 2000 })} />
              </div>
              <div>
                <label className="label" htmlFor="s-floor">{t('facts.floor')}</label>
                <input id="s-floor" type="number" min="1" max="80" className="field" value={form.floor}
                  onChange={(e) => set({ floor: Number(e.target.value) || 1 })} />
              </div>
              <div>
                <label className="label" htmlFor="s-floors">{lang === 'en' ? 'Floors in building' : 'Этажей в доме'}</label>
                <input id="s-floors" type="number" min="1" max="80" className="field" value={form.floors}
                  onChange={(e) => set({ floors: Number(e.target.value) || 1 })} />
              </div>
              <div className="sm:col-span-2">
                <p className="label">{t('filter.renovation')}</p>
                <div className="flex flex-wrap gap-2">
                  {RENOVATIONS.map((rv) => (
                    <button key={rv.id} type="button" onClick={() => set({ renovation: rv.id })}
                      className={`chip ${form.renovation === rv.id ? 'chip-on' : ''}`}>
                      {lang === 'en' ? rv.en : rv.ru}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button type="button" onClick={() => setSubmitted(true)} className="btn-primary mt-6 w-full">
              {t('cta.calculate')}
            </button>
          </div>

          {/* ---------------------------------------------------- result */}
          <div className="space-y-4">
            <div className="rounded-2xl bg-ink p-6 text-white">
              <p className="text-[13px] uppercase tracking-wide text-white/60">{t('sell.result')}</p>
              <p className="mt-2 text-[30px] font-extrabold leading-none tracking-[-0.02em] sm:text-[36px]">
                {money(estimate.low, { compact: true })} — {money(estimate.high, { compact: true })}
              </p>
              <p className="mt-3 text-[14px] text-white/70">
                {t('sell.mid')}: <b className="text-white">{money(estimate.mid)}</b> · {num(estimate.perM2)} {lang === 'en' ? '₽/m²' : '₽/м²'}
              </p>
              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/15 pt-4 text-[13px]">
                <div>
                  <p className="text-white/60">
                    {form.district
                      ? (lang === 'en' ? `${form.district} average` : `Средняя по району`)
                      : (lang === 'en' ? 'Basis used' : 'База расчёта')}
                  </p>
                  <p className="mt-0.5 text-[15px] font-bold">{num(estimate.basePerM2)} {lang === 'en' ? '₽/m²' : '₽/м²'}</p>
                  {!form.district && (
                    <p className="mt-0.5 text-[11.5px] text-white/50">
                      {lang === 'en' ? 'city-wide — pick a district to narrow it' : 'по городу — выберите район для точности'}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-white/60">{lang === 'en' ? 'City average' : 'Средняя по городу'}</p>
                  <p className="mt-0.5 text-[15px] font-bold">{num(estimate.cityAvg)} {lang === 'en' ? '₽/m²' : '₽/м²'}</p>
                </div>
              </div>
              {submitted && (
                <div className="mt-5 flex items-start gap-2 rounded-xl2 bg-white/10 px-3.5 py-3 text-[13px] text-white/85">
                  <IcCheck width={16} height={16} className="mt-0.5 shrink-0 text-brand-300" />
                  {lang === 'en'
                    ? 'A specialist will call to walk through the range and what moves it. No obligation.'
                    : 'Специалист позвонит и разберёт диапазон и что на него влияет. Без обязательств.'}
                </div>
              )}
            </div>

            <p className="flex gap-2 rounded-xl2 bg-ink-bg px-4 py-3 text-[12.5px] leading-relaxed text-ink-mute">
              <IcInfo width={15} height={15} className="mt-0.5 shrink-0" />
              {t('sell.disclaimer')}
            </p>

            <div className="rounded-2xl bg-white p-5 ring-1 ring-ink-line">
              <h3 className="text-[16px] font-extrabold">{t('sell.fee')}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-mute">{t('sell.feeText')}</p>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-[26px] font-extrabold">{money(149000)}</span>
                <span className="text-[13px] text-ink-mute">
                  {lang === 'en' ? 'fixed, paid at closing' : 'фиксированно, оплата при сделке'}
                </span>
              </div>
              <p className="mt-2 text-[12.5px] text-ink-mute">
                {lang === 'en'
                  ? `A 2% commission on this estimate would be ${money(estimate.mid * 0.02, { compact: true })}.`
                  : `Комиссия 2% от этой оценки составила бы ${money(estimate.mid * 0.02, { compact: true })}.`}
              </p>
            </div>
          </div>
        </div>
      </section>

      {comps.length > 0 && (
        <section className="container-r py-8">
          <h2 className="sec-title">{t('sell.comparables')}</h2>
          <p className="sec-sub">
            {lang === 'en' ? 'Currently listed homes nearest to what you described.' : 'Объекты в продаже, ближайшие к вашему описанию.'}
          </p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {comps.map((l) => <ListingCard key={l.id} l={l} compact />)}
          </div>
        </section>
      )}

      <section className="container-r py-8">
        <h2 className="sec-title">{t('sell.plan')}</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plan.map(([title, text], i) => (
            <div key={title} className="rounded-2xl bg-white p-5 ring-1 ring-ink-line">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-50 text-[14px] font-extrabold text-brand-700">{i + 1}</span>
              <h3 className="mt-3.5 text-[16px] font-extrabold">{title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-ink-mute">{text}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/specialists" className="btn-dark">{t('spec.title')}</Link>
          <Link to="/search" className="btn-ghost">{t('nav.buy')}</Link>
        </div>
      </section>
    </div>
  );
}
