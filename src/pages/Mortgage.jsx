import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import MortgageCalc from '../components/MortgageCalc';
import { IcCalc, IcInfo } from '../components/Icons';
import { useI18n } from '../i18n';
import { PROGRAMS, affordability } from '../lib/mortgage';
import { money } from '../lib/format';

export default function Mortgage() {
  const { t, lang } = useI18n();
  const [params] = useSearchParams();
  const initialPrice = Number(params.get('price')) || 12_000_000;

  const [aff, setAff] = useState({ income: 350_000, obligations: 25_000, down: 3_000_000, rate: 17.9, years: 20 });
  const result = useMemo(
    () => affordability({ income: aff.income, obligations: aff.obligations, down: aff.down, rateAnnual: aff.rate, years: aff.years }),
    [aff],
  );

  const field = (key, label, step = 10_000) => (
    <div>
      <label className="label" htmlFor={`aff-${key}`}>{label}</label>
      <input
        id={`aff-${key}`}
        type="number"
        min="0"
        step={step}
        className="field"
        value={aff[key]}
        onChange={(e) => setAff({ ...aff, [key]: Math.max(0, Number(e.target.value) || 0) })}
      />
    </div>
  );

  return (
    <div className="pb-16">
      <section className="border-b border-ink-line bg-ink-bg/60">
        <div className="container-r py-12 sm:py-16">
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-[12.5px] font-bold text-brand-700">
            <IcCalc width={15} height={15} />{t('nav.mortgage')}
          </span>
          <h1 className="mt-4 text-[32px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[44px]">{t('mortgage.title')}</h1>
          <p className="mt-3 max-w-2xl text-[16px] text-ink-mute sm:text-[18px]">{t('mortgage.sub')}</p>
        </div>
      </section>

      <section className="container-r py-10">
        <MortgageCalc initialPrice={initialPrice} />
      </section>

      <section id="afford" className="container-r py-6">
        <h2 className="sec-title">{t('mortgage.affordability')}</h2>
        <p className="sec-sub">
          {lang === 'en'
            ? 'Working backwards from income, with the payment capped at 40% of it.'
            : 'Считаем от дохода: платёж не выше 40% от него.'}
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="grid gap-4 rounded-2xl bg-white p-5 ring-1 ring-ink-line sm:grid-cols-2 sm:p-6">
            {field('income', t('mortgage.monthlyIncome'))}
            {field('obligations', t('mortgage.obligations'), 5000)}
            {field('down', t('mortgage.down'), 100_000)}
            <div>
              <label className="label" htmlFor="aff-years">{t('mortgage.term')}</label>
              <input id="aff-years" type="number" min="3" max="30" className="field" value={aff.years}
                onChange={(e) => setAff({ ...aff, years: Math.min(30, Math.max(3, Number(e.target.value) || 3)) })} />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="aff-rate">{t('mortgage.rate')}</label>
              <input id="aff-rate" type="number" min="1" max="30" step="0.1" className="field" value={aff.rate}
                onChange={(e) => setAff({ ...aff, rate: Math.max(0.1, Number(e.target.value) || 0.1) })} />
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-brand-700 to-brand-900 p-6 text-white">
            <p className="text-[13px] uppercase tracking-wide text-white/70">{t('mortgage.canAfford')}</p>
            <p className="mt-2 text-[36px] font-extrabold leading-none tracking-[-0.02em]">
              {money(result.price, { compact: true })}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/20 pt-4 text-[13.5px]">
              <div>
                <p className="text-white/70">{t('mortgage.monthly')}</p>
                <p className="mt-0.5 text-[17px] font-bold">{money(result.monthly)}</p>
              </div>
              <div>
                <p className="text-white/70">{t('mortgage.loan')}</p>
                <p className="mt-0.5 text-[17px] font-bold">{money(result.loan, { compact: true })}</p>
              </div>
            </div>
            <p className="mt-5 text-[12.5px] leading-relaxed text-white/70">
              {lang === 'en'
                ? 'A comfortable budget, not a maximum. Banks may approve more; that does not make it a good idea.'
                : 'Это комфортный бюджет, а не максимум. Банк может одобрить больше — это не значит, что так стоит делать.'}
            </p>
          </div>
        </div>
      </section>

      <section className="container-r py-8">
        <h2 className="sec-title">{t('mortgage.programs')}</h2>
        <div className="mt-5 overflow-hidden rounded-2xl ring-1 ring-ink-line">
          <table className="w-full text-left text-[14px]">
            <thead className="bg-ink-bg text-[12px] uppercase tracking-wide text-ink-mute">
              <tr>
                <th className="px-4 py-3 font-bold">{lang === 'en' ? 'Programme' : 'Программа'}</th>
                <th className="px-4 py-3 text-right font-bold">{t('mortgage.rate')}</th>
                <th className="px-4 py-3 text-right font-bold">{lang === 'en' ? 'Min. down' : 'Мин. взнос'}</th>
                <th className="px-4 py-3 text-right font-bold">{lang === 'en' ? 'Max. amount' : 'Макс. сумма'}</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {PROGRAMS.map((p) => (
                <tr key={p.id} className="border-t border-ink-line">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-ink">{lang === 'en' ? p.en : p.ru}</p>
                    <p className="mt-0.5 text-[12.5px] text-ink-mute">{lang === 'en' ? p.noteEn : p.noteRu}</p>
                  </td>
                  <td className="px-4 py-3.5 text-right font-bold tabular-nums">{p.rate.toFixed(1).replace('.', ',')}%</td>
                  <td className="px-4 py-3.5 text-right tabular-nums text-ink-soft">{p.downMin}%</td>
                  <td className="px-4 py-3.5 text-right tabular-nums text-ink-soft">{money(p.maxAmount, { compact: true })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 flex gap-2 text-[12.5px] leading-relaxed text-ink-mute">
          <IcInfo width={15} height={15} className="mt-0.5 shrink-0" />
          {t('mortgage.demoNote')}
        </p>
      </section>

      <section className="container-r py-6">
        <div className="rounded-2xl bg-white p-6 ring-1 ring-ink-line">
          <h2 className="text-[20px] font-extrabold">
            {lang === 'en' ? 'Before you sign' : 'До подписания'}
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {(lang === 'en'
              ? [
                'Compare the total cost of credit, not the headline rate — insurance, buydown fees and valuation belong in the number.',
                'Check whether the rate floats after year one. Many advertised rates apply for 12 months.',
                'Ask how early repayment works: shortening the term usually beats shortening the payment.',
                'For a new development, confirm the escrow account and that the bank is accredited with the developer.',
              ]
              : [
                'Сравнивайте полную стоимость кредита, а не ставку: страховки, комиссия за снижение ставки и оценка входят в цифру.',
                'Проверьте, не становится ли ставка плавающей после первого года. Многие рекламные ставки действуют 12 месяцев.',
                'Уточните условия досрочного погашения: сокращение срока обычно выгоднее сокращения платежа.',
                'Для новостройки подтвердите эскроу-счёт и аккредитацию банка у застройщика.',
              ]).map((line) => (
              <li key={line} className="flex gap-2.5 text-[14.5px] leading-relaxed text-ink-soft">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                {line}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
