import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ListingCard from '../components/ListingCard';
import { IcArrowRight, IcCheck, IcInfo } from '../components/Icons';
import { useI18n } from '../i18n';
import { DEFAULT_FILTERS, cityCounts, geo, search } from '../lib/filters';
import { money } from '../lib/format';

export default function Rent() {
  const { t, lang } = useI18n();
  const [city, setCity] = useState('');
  const [rooms, setRooms] = useState([]);

  const counts = useMemo(() => cityCounts('rent'), []);
  const results = useMemo(
    () => search({ ...DEFAULT_FILTERS, deal: 'rent', city, rooms, sort: 'newest' }),
    [city, rooms],
  );

  const toggleRoom = (r) => setRooms((p) => (p.includes(r) ? p.filter((x) => x !== r) : [...p, r]));

  const facts = lang === 'en'
    ? [
      ['No tenant commission', 'The viewing is run by a salaried employee. There is no fee to pass on to you.'],
      ['Deposit is not a fee', 'It returns on move-out minus documented damage. We photo-log the flat on day one.'],
      ['Indexation agreed up front', 'Once a year, capped. No “from tomorrow, plus 15%”.'],
      ['Bilingual contract', 'Standard lease in Russian and English, with an inventory annex and meter readings.'],
    ]
    : [
      ['Без комиссии с арендатора', 'Показ проводит штатный сотрудник — комиссию перекладывать не на кого.'],
      ['Депозит — это не комиссия', 'Возвращается при выезде за вычетом подтверждённого ущерба. В день заезда делаем фото-опись.'],
      ['Индексация оговорена заранее', 'Раз в год, не выше согласованного потолка. Никаких «с завтрашнего +15%».'],
      ['Договор на двух языках', 'Типовой договор на русском и английском, с описью имущества и показаниями счётчиков.'],
    ];

  const median = results.length
    ? [...results].map((r) => r.price).sort((a, b) => a - b)[Math.floor(results.length / 2)]
    : 0;

  return (
    <div className="pb-16">
      <section className="border-b border-ink-line bg-ink-bg/60">
        <div className="container-r py-12 sm:py-16">
          <h1 className="max-w-3xl text-[32px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[44px]">
            {t('rent.title')}
          </h1>
          <p className="mt-3 max-w-2xl text-[16px] text-ink-mute sm:text-[18px]">{t('rent.sub')}</p>

          <div className="mt-7 flex flex-wrap gap-2">
            <button type="button" onClick={() => setCity('')} className={`chip ${city === '' ? 'chip-on' : ''}`}>
              {t('common.all')}
            </button>
            {geo.filter((c) => counts[c.id]).map((c) => (
              <button key={c.id} type="button" onClick={() => setCity(c.id)} className={`chip ${city === c.id ? 'chip-on' : ''}`}>
                {lang === 'en' ? c.en : c.ru}
                <span className="text-ink-mute">{counts[c.id]}</span>
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {[0, 1, 2, 3, 4].map((r) => (
              <button key={r} type="button" onClick={() => toggleRoom(r)} className={`chip ${rooms.includes(r) ? 'chip-on' : ''}`}>
                {r === 0 ? t('filter.studio') : `${r} ${t('filter.rooms').toLowerCase()}`}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="container-r py-10">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map(([title, text]) => (
            <div key={title} className="rounded-2xl bg-white p-5 ring-1 ring-ink-line">
              <IcCheck width={20} height={20} className="text-brand-600" />
              <h3 className="mt-3 text-[16px] font-extrabold">{title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-mute">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-r">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="sec-title">
            {results.length} {t('search.results')}
          </h2>
          {median > 0 && (
            <p className="text-[14px] text-ink-mute">
              {lang === 'en' ? 'Median rent' : 'Медианная аренда'}: <b className="text-ink">{money(median)}</b>{t('card.perMonth')}
            </p>
          )}
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {results.slice(0, 12).map((l) => <ListingCard key={l.id} l={l} />)}
        </div>

        {results.length > 12 && (
          <div className="mt-8 text-center">
            <Link
              to={`/search?deal=rent${city ? `&city=${city}` : ''}${rooms.length ? `&rooms=${rooms.join(',')}` : ''}`}
              className="btn-primary"
            >
              {t('cta.showAll')} · {results.length} <IcArrowRight width={17} height={17} />
            </Link>
          </div>
        )}

        {results.length === 0 && (
          <div className="rounded-2xl bg-ink-bg/70 px-6 py-16 text-center">
            <p className="text-[19px] font-extrabold">{t('search.noResults')}</p>
            <p className="mx-auto mt-2 max-w-md text-[14.5px] text-ink-mute">{t('search.noResultsHint')}</p>
          </div>
        )}
      </section>

      <section className="container-r pt-12">
        <p className="flex gap-2.5 rounded-2xl bg-brand-50 px-5 py-4 text-[13.5px] leading-relaxed text-brand-800">
          <IcInfo width={17} height={17} className="mt-0.5 shrink-0" />
          {lang === 'en'
            ? 'Rillow does not charge tenants. If anyone asks you for a “viewing fee” or an “agent fee” in our name, that person does not work here — report it and we will investigate.'
            : 'Rillow не берёт денег с арендатора. Если кто-то от нашего имени просит «плату за показ» или «комиссию агенту» — этот человек у нас не работает. Сообщите нам, мы разберёмся.'}
        </p>
      </section>
    </div>
  );
}
