import { Link } from 'react-router-dom';
import Logo from './Logo';
import { useI18n } from '../i18n';
import { geo, cityCounts } from '../lib/filters';

export default function Footer() {
  const { t, lang } = useI18n();
  const counts = cityCounts('sale');

  const cols = [
    {
      title: t('footer.company'),
      links: [
        { to: '/about', label: t('nav.about') },
        { to: '/specialists', label: t('nav.specialists') },
        { to: '/journal', label: t('nav.journal') },
        { to: '/about#promise', label: lang === 'en' ? 'Our commitments' : 'Обязательства' },
        { to: '/contact', label: t('nav.contact') },
      ],
    },
    {
      title: t('footer.services'),
      links: [
        { to: '/search?deal=sale', label: t('nav.buy') },
        { to: '/rent', label: t('nav.rent') },
        { to: '/sell', label: t('nav.sell') },
        { to: '/mortgage', label: t('nav.mortgage') },
      ],
    },
    {
      title: t('footer.help'),
      links: [
        { to: '/about#how', label: t('home.how') },
        { to: '/mortgage#afford', label: t('mortgage.affordability') },
        { to: '/saved', label: t('nav.saved') },
        { to: '/compare', label: t('nav.compare') },
        { to: '/create', label: t('nav.addListing') },
        { to: '/credits', label: t('credits.link') },
      ],
    },
  ];

  return (
    <footer className="mt-20 border-t border-ink-line bg-ink-bg/60">
      <div className="container-r py-12">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Logo size={30} />
            <p className="mt-4 max-w-sm text-[14.5px] leading-relaxed text-ink-mute">
              {t('home.heroSub')}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="chip cursor-default">{t('spec.salary')}</span>
              <span className="chip cursor-default">{t('home.valueProp2')}</span>
            </div>
          </div>

          {cols.map((c) => (
            <div key={c.title}>
              <h3 className="text-[13px] font-bold uppercase tracking-wider text-ink-mute">{c.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {c.links.map((l) => (
                  <li key={l.to + l.label}>
                    <Link to={l.to} className="text-[14.5px] text-ink-soft transition hover:text-brand-700">{l.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 border-t border-ink-line pt-8">
          <h3 className="text-[13px] font-bold uppercase tracking-wider text-ink-mute">{t('home.cities')}</h3>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            {geo.map((c) => (
              <Link
                key={c.id}
                to={`/search?city=${c.id}`}
                className="text-[14px] text-ink-soft transition hover:text-brand-700"
              >
                {lang === 'en' ? c.en : c.ru}
                <span className="ml-1 text-ink-mute">{counts[c.id] || 0}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-ink-line pt-6 text-[13px] text-ink-mute sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Rillow. {t('footer.rights')}</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <span>{t('footer.terms')}</span>
            <span>{t('footer.privacy')}</span>
            <span>{t('footer.cookies')}</span>
          </div>
        </div>

        <p className="mt-4 rounded-xl2 bg-white px-4 py-3 text-[12.5px] leading-relaxed text-ink-mute ring-1 ring-ink-line">
          <strong className="font-semibold text-ink-soft">{t('common.demo')}.</strong> {t('footer.demoNote')}
        </p>
      </div>
    </footer>
  );
}
