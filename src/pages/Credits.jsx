import { useMemo, useState } from 'react';
import photoData from '../data/photos.json';
import { IcInfo } from '../components/Icons';
import { useI18n } from '../i18n';

const KIND_LABEL = {
  exterior: ['Фасады', 'Exteriors'],
  house: ['Дома', 'Houses'],
  living: ['Гостиные', 'Living rooms'],
  kitchen: ['Кухни', 'Kitchens'],
  bedroom: ['Спальни', 'Bedrooms'],
  bathroom: ['Санузлы', 'Bathrooms'],
  hallway: ['Прихожие', 'Hallways'],
  view: ['Виды и балконы', 'Views and balconies'],
};

/**
 * Attribution page. CC BY and CC BY-SA both require credit, so the licence,
 * author and a link back to the source file are listed for every image the
 * site ships.
 */
export default function Credits() {
  const { t, lang } = useI18n();
  const photos = photoData.photos || [];
  const [kind, setKind] = useState('');

  const kinds = useMemo(() => {
    const m = new Map();
    photos.forEach((p) => m.set(p.kind, (m.get(p.kind) || 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [photos]);

  const shown = kind ? photos.filter((p) => p.kind === kind) : photos;

  return (
    <div className="container-r py-10 pb-20">
      <h1 className="text-[30px] font-extrabold tracking-[-0.03em] sm:text-[38px]">{t('credits.title')}</h1>
      <p className="mt-3 max-w-2xl text-[16px] text-ink-mute">{t('credits.sub')}</p>

      <p className="mt-5 flex max-w-3xl gap-2 rounded-2xl bg-ink-bg px-5 py-4 text-[13.5px] leading-relaxed text-ink-mute">
        <IcInfo width={16} height={16} className="mt-0.5 shrink-0" />
        {t('credits.note')}
      </p>

      <div className="mt-7 flex flex-wrap gap-2">
        <button type="button" onClick={() => setKind('')} className={`chip ${kind === '' ? 'chip-on' : ''}`}>
          {t('common.all')} <span className="text-ink-mute">{photos.length}</span>
        </button>
        {kinds.map(([k, n]) => (
          <button key={k} type="button" onClick={() => setKind(k)} className={`chip ${kind === k ? 'chip-on' : ''}`}>
            {(KIND_LABEL[k] || [k, k])[lang === 'en' ? 1 : 0]} <span className="text-ink-mute">{n}</span>
          </button>
        ))}
      </div>

      <p className="mt-6 text-[14px] text-ink-mute">{shown.length} {t('credits.photoCount')}</p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => (
          <figure key={p.file} className="overflow-hidden rounded-2xl bg-white ring-1 ring-ink-line">
            <img src={`/img/photos/${p.file}`} alt={p.title} loading="lazy" className="h-40 w-full object-cover" />
            <figcaption className="p-4 text-[12.5px] leading-relaxed">
              <p className="truncate font-semibold text-ink" title={p.title}>{p.title}</p>
              <p className="mt-1 text-ink-mute">
                <span className="text-ink-soft">{t('credits.author')}:</span> {p.author}
              </p>
              <p className="text-ink-mute">
                <span className="text-ink-soft">{t('credits.license')}:</span>{' '}
                {p.licenseUrl
                  ? <a className="link" href={p.licenseUrl} target="_blank" rel="noreferrer noopener">{p.license}</a>
                  : p.license}
              </p>
              <a className="link mt-1 inline-block" href={p.source} target="_blank" rel="noreferrer noopener">
                {t('credits.source')} — Wikimedia Commons
              </a>
            </figcaption>
          </figure>
        ))}
      </div>

      {shown.length === 0 && (
        <p className="rounded-2xl bg-ink-bg/70 px-6 py-16 text-center text-[15px] text-ink-mute">
          {lang === 'en'
            ? 'No photo manifest is bundled in this build — the site is using its drawn illustration library.'
            : 'В этой сборке нет манифеста фотографий — сайт использует библиотеку рисованных иллюстраций.'}
        </p>
      )}
    </div>
  );
}
