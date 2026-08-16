import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { IcArrowLeft } from '../components/Icons';
import { useI18n } from '../i18n';
import articles from '../data/articles.json';
import { dateShort } from '../lib/format';

export default function Article() {
  const { slug } = useParams();
  const { t, lang, f } = useI18n();
  const a = articles.find((x) => x.slug === slug);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [slug]);

  if (!a) {
    return (
      <div className="container-r py-24 text-center">
        <h1 className="text-[26px] font-extrabold">{t('common.error')}</h1>
        <Link to="/journal" className="btn-primary mt-6">{t('journal.all')}</Link>
      </div>
    );
  }

  const body = lang === 'en' ? a.bodyEn : a.body;
  const more = articles.filter((x) => x.id !== a.id).slice(0, 3);

  return (
    <article className="pb-16">
      <div className="container-r py-5">
        <Link to="/journal" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-mute hover:text-brand-700">
          <IcArrowLeft width={16} height={16} />{t('journal.all')}
        </Link>
      </div>

      <header className="container-r max-w-3xl">
        <span className="badge bg-brand-50 text-brand-700">{f(a, 'tag')}</span>
        <h1 className="mt-4 text-[32px] font-extrabold leading-[1.12] tracking-[-0.03em] sm:text-[42px]">{f(a, 'title')}</h1>
        <p className="mt-4 text-[18px] leading-relaxed text-ink-mute">{f(a, 'lead')}</p>
        <p className="mt-5 border-b border-ink-line pb-5 text-[13.5px] text-ink-mute">
          {dateShort(a.date, lang)} · {a.readMin} {t('journal.read')} · Rillow
        </p>
      </header>

      <div className="container-r mt-8 max-w-4xl">
        <img src={a.cover} alt="" className="w-full rounded-2xl object-cover" />
      </div>

      <div className="container-r mt-10 max-w-3xl">
        {body.map((p, i) => (
          <p key={i} className="mb-5 text-[17px] leading-[1.75] text-ink-soft">{p}</p>
        ))}

        <div className="mt-10 rounded-2xl bg-brand-50 p-6">
          <p className="text-[16px] font-extrabold text-brand-900">
            {lang === 'en' ? 'Rillow in one line' : 'Rillow одной строкой'}
          </p>
          <p className="mt-2 text-[15px] leading-relaxed text-brand-800">
            {lang === 'en'
              ? 'The person who shows you a home earns the same whether you buy it or walk away.'
              : 'Человек, который показывает вам квартиру, получает одинаково — купите вы её или уйдёте.'}
          </p>
          <Link to="/about" className="btn-primary mt-4">{t('nav.about')}</Link>
        </div>
      </div>

      <section className="container-r mt-14">
        <h2 className="sec-title">{t('journal.more')}</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          {more.map((x) => (
            <Link key={x.id} to={`/journal/${x.slug}`} className="group overflow-hidden rounded-2xl bg-white ring-1 ring-ink-line transition hover:shadow-card">
              <img src={x.cover} alt="" loading="lazy" className="h-40 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
              <div className="p-5">
                <span className="badge bg-brand-50 text-brand-700">{f(x, 'tag')}</span>
                <h3 className="mt-3 text-[16px] font-extrabold leading-snug">{f(x, 'title')}</h3>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </article>
  );
}
