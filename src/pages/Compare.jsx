import { Link } from 'react-router-dom';
import { IcCheck, IcClose, IcCompare, IcMinus } from '../components/Icons';
import { useI18n } from '../i18n';
import { useStore } from '../lib/store';
import { byId, featureLabel, specById } from '../lib/filters';
import { area as fmtArea, dateShort, money, num, pct, roomsLabel } from '../lib/format';

export default function Compare() {
  const { t, lang, f } = useI18n();
  const { compare, toggleCompare, clearCompare } = useStore();
  const items = compare.map((id) => byId.get(id)).filter(Boolean);

  if (!items.length) {
    return (
      <div className="container-r py-24 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-ink-bg text-ink-mute">
          <IcCompare width={26} height={26} />
        </span>
        <h1 className="mt-5 text-[26px] font-extrabold">{t('compare.empty')}</h1>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-ink-mute">{t('compare.emptyHint')}</p>
        <Link to="/search" className="btn-primary mt-6">{t('nav.buy')}</Link>
      </div>
    );
  }

  // "Best" markers: lowest price and ₽/m², largest area, highest Rillow score.
  const best = {
    price: Math.min(...items.map((l) => l.price)),
    perM2: Math.min(...items.filter((l) => l.perM2).map((l) => l.perM2)),
    area: Math.max(...items.map((l) => l.area)),
    score: Math.max(...items.map((l) => l.score)),
    days: Math.min(...items.map((l) => l.daysOnMarket)),
  };

  const allFeatures = [...new Set(items.flatMap((l) => l.features))];

  const rows = [
    [t('filter.price'), (l) => (
      <span className={l.price === best.price ? 'font-extrabold text-good' : 'font-bold'}>
        {money(l.price)}{l.dealType === 'rent' && <span className="text-[12px] font-normal text-ink-mute">{t('card.perMonth')}</span>}
      </span>
    )],
    [t('card.perM2'), (l) => (l.perM2
      ? <span className={l.perM2 === best.perM2 ? 'font-bold text-good' : ''}>{num(l.perM2)}</span>
      : '—')],
    ['Rillow score', (l) => (
      <span className={l.score === best.score ? 'font-bold text-good' : ''}>{l.score}/99</span>
    )],
    [t('facts.rooms'), (l) => roomsLabel(l.rooms, lang)],
    [t('facts.area'), (l) => (
      <span className={l.area === best.area ? 'font-bold text-good' : ''}>{fmtArea(l.area, lang)}</span>
    )],
    [t('facts.living'), (l) => fmtArea(l.livingArea, lang)],
    [t('facts.kitchen'), (l) => fmtArea(l.kitchenArea, lang)],
    [t('facts.floor'), (l) => (l.floor ? `${l.floor}/${l.floors}` : `${l.floors}`)],
    [t('facts.ceiling'), (l) => `${String(l.ceiling).replace('.', ',')} ${lang === 'en' ? 'm' : 'м'}`],
    [t('facts.built'), (l) => l.buildYear],
    [t('facts.walls'), (l) => (lang === 'en' ? l.wallsEn : l.wallsRu)],
    [t('facts.renovation'), (l) => (lang === 'en' ? l.renovationEn : l.renovationRu)],
    [t('facts.metro'), (l) => (l.metro ? `${f(l.metro, 'name')} · ${l.metro.minutes} ${t('common.min')}` : '—')],
    [t('filter.district'), (l) => f(l, 'district')],
    [t('card.daysOnMarket'), (l) => (
      <span className={l.daysOnMarket === best.days ? 'font-bold text-good' : ''}>{l.daysOnMarket}</span>
    )],
    [lang === 'en' ? 'Price vs district' : 'Цена к району', (l) => (l.dealType === 'sale' && l.transparency.districtAvgPerM2
      ? <span className={l.transparency.priceVsDistrict < 0 ? 'font-semibold text-good' : 'font-semibold text-warn'}>
        {pct(l.transparency.priceVsDistrict)}
      </span>
      : '—')],
    [t('card.verified'), (l) => (l.transparency.docsVerified
      ? <IcCheck width={18} height={18} className="text-good" />
      : <IcMinus width={18} height={18} className="text-ink-mute" />)],
    [t('listing.encumbrance'), (l) => (l.transparency.encumbrances
      ? <span className="text-warn">{l.transparency.encumbrances === 'mortgage' ? t('listing.mortgageEnc') : t('listing.shareEnc')}</span>
      : <IcCheck width={18} height={18} className="text-good" />)],
    [t('listing.altDeal'), (l) => (l.transparency.alternativeDeal ? t('common.yes') : t('common.no'))],
    [t('listing.hoa'), (l) => (l.hoaFee ? money(l.hoaFee) : '—')],
    [t('listing.utilities'), (l) => money(l.utilities)],
    [t('facts.listed'), (l) => dateShort(l.listedDate, lang)],
    [t('listing.specialist'), (l) => specById.get(l.specialistId)?.name || '—'],
  ];

  return (
    <div className="container-r py-8 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-extrabold tracking-[-0.03em] sm:text-[34px]">
          {t('compare.title')} <span className="text-[18px] font-medium text-ink-mute">{items.length}</span>
        </h1>
        <button type="button" onClick={clearCompare} className="btn-ghost btn-sm">{t('compare.clear')}</button>
      </div>

      <div className="mt-6 overflow-x-auto rounded-2xl ring-1 ring-ink-line">
        <table className="w-full min-w-[720px] border-collapse bg-white text-left text-[14px]">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 w-44 bg-white p-3" />
              {items.map((l) => (
                <th key={l.id} className="border-l border-ink-line p-3 align-top">
                  <div className="relative">
                    <Link to={`/listing/${l.slug}`}>
                      <img src={l.photos[0]} alt="" className="h-28 w-full rounded-xl2 object-cover" />
                      <p className="mt-2 truncate text-[15px] font-extrabold">{money(l.price, { compact: true })}</p>
                      <p className="truncate text-[12.5px] font-normal text-ink-mute">{f(l, 'address')}</p>
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleCompare(l.id)}
                      className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-ink shadow-sm hover:bg-white"
                      aria-label={t('saved.remove')}
                    >
                      <IcClose width={15} height={15} />
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, render], i) => (
              <tr key={label} className={i % 2 ? 'bg-ink-bg/40' : ''}>
                <th className={`sticky left-0 z-10 p-3 text-[13px] font-semibold text-ink-mute ${i % 2 ? 'bg-[#FAFBFC]' : 'bg-white'}`}>
                  {label}
                </th>
                {items.map((l) => (
                  <td key={l.id} className="border-l border-ink-line p-3 align-middle">{render(l)}</td>
                ))}
              </tr>
            ))}

            <tr>
              <th className="sticky left-0 z-10 bg-white p-3 align-top text-[13px] font-semibold text-ink-mute">
                {t('filter.features')}
              </th>
              {items.map((l) => (
                <td key={l.id} className="border-l border-ink-line p-3 align-top">
                  <ul className="space-y-1">
                    {allFeatures.map((ft) => (
                      <li key={ft} className={`flex items-center gap-1.5 text-[12.5px] ${l.features.includes(ft) ? 'text-ink' : 'text-ink-mute/50'}`}>
                        {l.features.includes(ft)
                          ? <IcCheck width={13} height={13} className="shrink-0 text-good" />
                          : <IcMinus width={13} height={13} className="shrink-0" />}
                        {featureLabel(ft, lang)}
                      </li>
                    ))}
                  </ul>
                </td>
              ))}
            </tr>

            <tr>
              <th className="sticky left-0 z-10 bg-white p-3" />
              {items.map((l) => (
                <td key={l.id} className="border-l border-ink-line p-3">
                  <Link to={`/listing/${l.slug}`} className="btn-primary btn-sm w-full">{t('cta.more')}</Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-[12.5px] text-ink-mute">
        {lang === 'en'
          ? 'Green marks the best value in the row among the homes you are comparing — not across the whole market.'
          : 'Зелёным отмечено лучшее значение в строке среди сравниваемых объектов — не по всему рынку.'}
      </p>
    </div>
  );
}
