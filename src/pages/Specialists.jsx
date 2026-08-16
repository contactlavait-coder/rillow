import { useMemo, useState } from 'react';
import SpecialistCard from '../components/SpecialistCard';
import BookShowingModal from '../components/BookShowingModal';
import { IcCheck, IcInfo } from '../components/Icons';
import { useI18n } from '../i18n';
import { geo, specialists } from '../lib/filters';
import { num } from '../lib/format';

export default function Specialists() {
  const { t, lang } = useI18n();
  const [city, setCity] = useState('');
  const [booking, setBooking] = useState(null);

  const cities = useMemo(() => {
    const ids = new Set(specialists.map((s) => s.cityId));
    return geo.filter((c) => ids.has(c.id));
  }, []);

  const list = useMemo(
    () => specialists.filter((s) => !city || s.cityId === city).sort((a, b) => b.rating - a.rating),
    [city],
  );

  const totals = useMemo(() => ({
    showings: specialists.reduce((s, x) => s + x.showings, 0),
    rating: specialists.reduce((s, x) => s + x.rating, 0) / specialists.length,
    reply: Math.round(specialists.reduce((s, x) => s + x.responseMin, 0) / specialists.length),
  }), []);

  return (
    <div className="pb-16">
      <section className="border-b border-ink-line bg-ink">
        <div className="container-r py-12 sm:py-16">
          <h1 className="max-w-3xl text-[32px] font-extrabold leading-tight tracking-[-0.03em] text-white sm:text-[44px]">
            {t('spec.title')}
          </h1>
          <p className="mt-3 max-w-2xl text-[16px] text-white/70 sm:text-[18px]">{t('spec.sub')}</p>

          <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
            {[
              [num(specialists.length), t('home.stat2')],
              [num(totals.showings), t('spec.showings')],
              [totals.rating.toFixed(2).replace('.', ','), t('spec.rating')],
              [`~${totals.reply} ${t('book.min')}`, t('home.stat3')],
            ].map(([v, label]) => (
              <div key={label}>
                <p className="text-[26px] font-extrabold leading-none text-white">{v}</p>
                <p className="mt-1.5 text-[12.5px] text-white/60">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-r py-10">
        <div className="rounded-2xl bg-brand-50 p-5 sm:p-6">
          <h2 className="text-[19px] font-extrabold text-brand-900">{t('spec.salary')}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {(lang === 'en'
              ? [
                'Fixed monthly salary. No percentage of any sale, ever.',
                'Bonus tied to response time, client ratings and record completeness — never to price.',
                'Required to disclose known downsides of every home they show.',
              ]
              : [
                'Фиксированный оклад. Никакого процента со сделки — никогда.',
                'Премия за скорость ответа, оценки клиентов и полноту данных об объекте — не за цену.',
                'Обязаны раскрывать известные недостатки каждого объекта.',
              ]).map((line) => (
              <p key={line} className="flex gap-2.5 text-[14px] leading-relaxed text-brand-800">
                <IcCheck width={17} height={17} className="mt-0.5 shrink-0" />
                {line}
              </p>
            ))}
          </div>
        </div>
      </section>

      <section className="container-r">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setCity('')} className={`chip ${city === '' ? 'chip-on' : ''}`}>
            {t('spec.allCities')}
          </button>
          {cities.map((c) => (
            <button key={c.id} type="button" onClick={() => setCity(c.id)} className={`chip ${city === c.id ? 'chip-on' : ''}`}>
              {lang === 'en' ? c.en : c.ru}
              <span className="text-ink-mute">{specialists.filter((s) => s.cityId === c.id).length}</span>
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {list.map((s) => (
            <SpecialistCard key={s.id} s={s} onBook={() => setBooking(s)} />
          ))}
        </div>

        <p className="mt-8 flex gap-2.5 rounded-2xl bg-ink-bg px-5 py-4 text-[13px] leading-relaxed text-ink-mute">
          <IcInfo width={16} height={16} className="mt-0.5 shrink-0" />
          {lang === 'en'
            ? 'Specialists are re-certified every six months at Rillow Academy across law, mortgage, valuation, building condition and communication. Ratings come only from clients who completed a viewing.'
            : 'Специалисты проходят аттестацию раз в полгода в Rillow Academy: право, ипотека, оценка, техническое состояние дома, коммуникация. Оценки ставят только клиенты, которые дошли до показа.'}
        </p>
      </section>

      <BookShowingModal listing={null} specialist={booking} open={!!booking} onClose={() => setBooking(null)} />
    </div>
  );
}
