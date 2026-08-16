import { useI18n } from '../i18n';
import { IcCheck, IcDoc, IcEye, IcInfo, IcShield, IcWarn } from './Icons';
import { dateShort, money, num, pct } from '../lib/format';

function Row({ ok, label, value, note }) {
  return (
    <div className="flex items-start gap-3 border-b border-ink-line py-3 last:border-0">
      <span
        className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${
          ok === true ? 'bg-good/12 text-good' : ok === false ? 'bg-warn/12 text-warn' : 'bg-ink-bg text-ink-mute'}`}
      >
        {ok === true ? <IcCheck width={14} height={14} /> : ok === false ? <IcWarn width={14} height={14} /> : <IcInfo width={14} height={14} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] text-ink-soft">{label}</p>
        {note && <p className="mt-0.5 text-[12.5px] text-ink-mute">{note}</p>}
      </div>
      <p className="shrink-0 text-right text-[14px] font-semibold text-ink">{value}</p>
    </div>
  );
}

/**
 * The transparency block. Deliberately shows unflattering facts too — chain
 * deals, encumbrances, price above the district average.
 */
export default function TransparencyPanel({ l }) {
  const { t, lang } = useI18n();
  const x = l.transparency;

  const ownerLabel = {
    owner: t('listing.owner'), developer: t('listing.developer'), agency: t('listing.agency'),
  }[x.ownerType];

  const encLabel = x.encumbrances === 'mortgage' ? t('listing.mortgageEnc')
    : x.encumbrances === 'minor_share' ? t('listing.shareEnc') : null;

  return (
    <div className="rounded-2xl bg-white p-5 ring-1 ring-ink-line sm:p-6">
      <div className="flex items-start gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl2 ${x.docsVerified ? 'bg-good/12 text-good' : 'bg-warn/12 text-warn'}`}>
          <IcShield width={22} height={22} />
        </span>
        <div>
          <h2 className="text-[19px] font-extrabold">{t('listing.transparency')}</h2>
          <p className="mt-0.5 text-[13.5px] text-ink-mute">
            {x.docsVerified ? t('listing.docsVerified') : t('listing.docsPending')}
            {' · '}{t('listing.lastCheck')} {dateShort(x.lastCheck, lang)}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <Row
          ok={x.docsVerified}
          label={lang === 'en' ? 'Title documents' : 'Правоустанавливающие документы'}
          value={x.docsVerified ? t('common.yes') : t('listing.docsPending')}
        />
        <Row
          ok={x.encumbrances ? false : true}
          label={t('listing.encumbrance')}
          value={encLabel || t('listing.encumbranceNone')}
          note={x.encumbrances === 'mortgage'
            ? (lang === 'en' ? 'Can be cleared at closing — ask your specialist how' : 'Снимается при сделке — специалист расскажет как')
            : x.encumbrances === 'minor_share'
              ? (lang === 'en' ? 'Requires guardianship authority approval' : 'Требуется согласие органов опеки')
              : null}
        />
        <Row
          ok={null}
          label={lang === 'en' ? 'Seller' : 'Продавец'}
          value={ownerLabel}
          note={`${x.ownersCount} ${t('listing.ownersCount')} · ${t('listing.ownedSince')} ${x.ownedSince}`}
        />
        <Row
          ok={x.alternativeDeal ? false : true}
          label={t('listing.altDeal')}
          value={x.alternativeDeal ? t('common.yes') : t('common.no')}
          note={x.alternativeDeal ? t('listing.altDealYes') : t('listing.altDealNo')}
        />
        <Row
          ok={x.registeredPeople === 0 ? true : null}
          label={lang === 'en' ? 'Registered residents' : 'Зарегистрировано в квартире'}
          value={num(x.registeredPeople)}
        />
        {l.dealType === 'sale' && x.districtAvgPerM2 && (
          (x.districtSample || 0) >= 3 ? (
            <Row
              ok={x.priceVsDistrict < 0 ? true : x.priceVsDistrict > 8 ? false : null}
              label={lang === 'en' ? 'Price vs district average' : 'Цена относительно района'}
              value={pct(x.priceVsDistrict)}
              note={`${lang === 'en' ? 'District average' : 'Средняя по району'} ${money(x.districtAvgPerM2, { currency: false })} ${lang === 'en' ? '₽/m²' : '₽/м²'} · ${x.districtSample} ${lang === 'en' ? 'comparables' : 'сопоставимых'}`}
            />
          ) : (
            <Row
              ok={null}
              label={lang === 'en' ? 'Price vs district average' : 'Цена относительно района'}
              value={lang === 'en' ? 'Not enough data' : 'Мало данных'}
              note={lang === 'en'
                ? `Only ${x.districtSample || 0} comparable listing(s) in this district — we would rather say nothing than imply precision we do not have.`
                : `В этом районе всего ${x.districtSample || 0} сопоставимых объекта — лучше промолчать, чем изображать точность, которой нет.`}
            />
          )
        )}
        <Row
          ok={null}
          label={t('listing.cadastral')}
          value={<span className="font-mono text-[12.5px]">{x.cadastralNumber}</span>}
        />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [IcEye, num(l.views), t('listing.views')],
          [IcDoc, num(x.showingsLast30), t('listing.showings30')],
          [IcDoc, num(x.offersLast30), t('listing.offers30')],
          [IcInfo, num(l.daysOnMarket), t('card.daysOnMarket')],
        ].map(([Icon, value, label], i) => (
          <div key={i} className="rounded-xl2 bg-ink-bg/70 p-3">
            <Icon width={16} height={16} className="text-ink-mute" />
            <p className="mt-1.5 text-[19px] font-extrabold leading-none">{value}</p>
            <p className="mt-1 text-[12px] leading-tight text-ink-mute">{label}</p>
          </div>
        ))}
      </div>

      <p className="mt-4 flex gap-2 rounded-xl2 bg-brand-50 px-3.5 py-3 text-[12.5px] leading-relaxed text-brand-800">
        <IcInfo width={16} height={16} className="mt-0.5 shrink-0" />
        {lang === 'en'
          ? 'We publish this block whether or not it flatters the seller. If something here is wrong, tell your specialist — corrections are logged.'
          : 'Мы публикуем этот блок независимо от того, выгоден ли он продавцу. Если здесь ошибка — скажите специалисту, все правки фиксируются.'}
      </p>
    </div>
  );
}
