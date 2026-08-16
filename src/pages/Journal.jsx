import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n';
import articles from '../data/articles.json';
import { dateShort } from '../lib/format';

export default function Journal() {
  const { t, lang, f } = useI18n();
  const [tag, setTag] = useState('');

  const tags = useMemo(() => {
    const m = new Map();
    articles.forEach((a) => m.set(a.tag, lang === 'en' ? a.tagEn : a.tag));
    return [...m.entries()];
  }, [lang]);

  const list = tag ? articles.filter((a) => a.tag === tag) : articles;
  const [lead, ...rest] = list;

  return (
    <div className="pb-16">
      <section className="border-b border-ink-line bg-ink-bg/60">
        <div className="container-r py-12 sm:py-16">
          <h1 className="text-[32px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[44px]">{t('journal.title')}</h1>
          <p className="mt-3 max-w-2xl text-[16px] text-ink-mute sm:text-[18px]">{t('journal.sub')}</p>
          <div className="mt-7 flex flex-wrap gap-2">
            <button type="button" onClick={() => setTag('')} className={`chip ${tag === '' ? 'chip-on' : ''}`}>
              {t('journal.all')}
            </button>
            {tags.map(([id, label]) => (
              <button key={id} type="button" onClick={() => setTag(id)} className={`chip ${tag === id ? 'chip-on' : ''}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="container-r py-10">
        {lead && (
          <Link to={`/journal/${lead.slug}`} className="group grid gap-6 overflow-hidden rounded-3xl bg-white ring-1 ring-ink-line md:grid-cols-2">
            <div className="overflow-hidden">
              <img src={lead.cover} alt="" className="h-64 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] md:h-full" />
            </div>
            <div className="p-6 sm:p-8">
              <span className="badge bg-brand-50 text-brand-700">{f(lead, 'tag')}</span>
              <h2 className="mt-4 text-[24px] font-extrabold leading-snug sm:text-[30px]">{f(lead, 'title')}</h2>
              <p className="mt-3 text-[15.5px] leading-relaxed text-ink-mute">{f(lead, 'lead')}</p>
              <p className="mt-5 text-[13px] text-ink-mute">
                {dateShort(lead.date, lang)} · {lead.readMin} {t('journal.read')}
              </p>
            </div>
          </Link>
        )}

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((a) => (
            <Link key={a.id} to={`/journal/${a.slug}`} className="group overflow-hidden rounded-2xl bg-white ring-1 ring-ink-line transition hover:shadow-card">
              <img src={a.cover} alt="" loading="lazy" className="h-44 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
              <div className="p-5">
                <span className="badge bg-brand-50 text-brand-700">{f(a, 'tag')}</span>
                <h3 className="mt-3 text-[17px] font-extrabold leading-snug">{f(a, 'title')}</h3>
                <p className="mt-2 line-clamp-3 text-[14px] leading-relaxed text-ink-mute">{f(a, 'lead')}</p>
                <p className="mt-3 text-[12.5px] text-ink-mute">
                  {dateShort(a.date, lang)} · {a.readMin} {t('journal.read')}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
