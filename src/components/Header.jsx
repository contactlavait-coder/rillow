import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Logo from './Logo';
import { IcChevronDown, IcClose, IcCompare, IcGlobe, IcHeart, IcMenu, IcPlus, IcSearch, IcUser } from './Icons';
import { useAuth } from '../lib/auth';
import { useI18n } from '../i18n';
import { useStore } from '../lib/store';
import { listings } from '../lib/filters';

const NAV = [
  { to: '/search?deal=sale', key: 'nav.buy', match: '/search' },
  { to: '/rent', key: 'nav.rent' },
  { to: '/sell', key: 'nav.sell' },
  { to: '/mortgage', key: 'nav.mortgage' },
  { to: '/specialists', key: 'nav.specialists' },
  { to: '/about', key: 'nav.about' },
  { to: '/journal', key: 'nav.journal' },
  { to: '/contact', key: 'nav.contact' },
];

/** Suggestions come straight off the dataset — cities, districts, metro. */
function buildSuggestions() {
  const cities = new Map();
  const districts = new Map();
  const metro = new Map();
  listings.forEach((l) => {
    cities.set(l.city, { type: 'city', ru: l.city, en: l.cityEn, id: l.cityId, n: (cities.get(l.city)?.n || 0) + 1 });
    const dk = `${l.city}|${l.district}`;
    districts.set(dk, { type: 'district', ru: l.district, en: l.districtEn, city: l.city, cityId: l.cityId, n: (districts.get(dk)?.n || 0) + 1 });
    if (l.metro) {
      const mk = `${l.city}|${l.metro.name}`;
      metro.set(mk, { type: 'metro', ru: l.metro.name, en: l.metro.nameEn, city: l.city, cityId: l.cityId, n: (metro.get(mk)?.n || 0) + 1 });
    }
  });
  return [...cities.values(), ...districts.values(), ...metro.values()];
}
const SUGGESTIONS = buildSuggestions();
const norm = (s) => (s || '').toLowerCase().replace(/ё/g, 'е').trim();

export default function Header() {
  const { t, lang, toggle } = useI18n();
  const { saved, compare } = useStore();
  const { user, status, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState('');
  const [focus, setFocus] = useState(false);
  const nav = useNavigate();
  const loc = useLocation();
  const boxRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => { setOpen(false); setFocus(false); setMenu(false); }, [loc.pathname, loc.search]);
  useEffect(() => {
    if (!menu) return undefined;
    const onDown = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false); };
    const onKey = (e) => { if (e.key === 'Escape') setMenu(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menu]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);
  useEffect(() => {
    const onDoc = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setFocus(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const isSearchPage = loc.pathname === '/search';
  const matches = q.trim().length > 0
    ? SUGGESTIONS.filter((s) => norm(lang === 'en' ? s.en : s.ru).includes(norm(q)))
      .sort((a, b) => b.n - a.n).slice(0, 7)
    : [];

  const go = (params) => {
    const p = new URLSearchParams(params);
    nav(`/search?${p.toString()}`);
    setQ('');
    setFocus(false);
  };
  const submit = (e) => {
    e.preventDefault();
    const deal = new URLSearchParams(loc.search).get('deal') === 'rent' || loc.pathname === '/rent' ? 'rent' : 'sale';
    go({ q: q.trim(), deal });
  };
  const applySuggestion = (s) => {
    const deal = new URLSearchParams(loc.search).get('deal') === 'rent' || loc.pathname === '/rent' ? 'rent' : 'sale';
    if (s.type === 'city') go({ city: s.id, deal });
    else if (s.type === 'district') go({ city: s.cityId, districts: s.ru, deal });
    else go({ city: s.cityId, q: s.ru, deal });
  };

  return (
    <header className="sticky top-0 z-[1000] border-b border-ink-line bg-white/95 backdrop-blur-md">
      <div className="container-r flex h-16 items-center gap-3">
        <Link to="/" aria-label="Rillow" className="shrink-0">
          <Logo size={30} />
        </Link>

        {/* compact search — hidden on the search page, which has its own */}
        {!isSearchPage && (
          <div ref={boxRef} className="relative ml-2 hidden min-w-0 flex-1 shrink max-w-xs 2xl:block">
            <form onSubmit={submit}>
              <div className="relative">
                <IcSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-mute" width={18} height={18} />
                <input
                  value={q}
                  onChange={(e) => { setQ(e.target.value); setFocus(true); }}
                  onFocus={() => setFocus(true)}
                  placeholder={t('search.placeholderShort')}
                  aria-label={t('search.placeholder')}
                  className="field h-10 py-0 pl-9 text-sm"
                />
              </div>
            </form>
            {focus && matches.length > 0 && (
              <ul className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-xl2 border border-ink-line bg-white py-1 shadow-pop animate-pop-in">
                {matches.map((s) => (
                  <li key={`${s.type}-${s.ru}-${s.city || ''}`}>
                    <button
                      type="button"
                      onClick={() => applySuggestion(s)}
                      className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm hover:bg-ink-bg"
                    >
                      <span className="truncate">
                        <span className="font-medium">{lang === 'en' ? s.en : s.ru}</span>
                        {s.city && <span className="text-ink-mute"> · {s.city}</span>}
                      </span>
                      <span className="shrink-0 text-xs text-ink-mute">{s.n}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <nav className="mx-auto hidden min-w-0 shrink items-center gap-0 overflow-hidden xl:flex 2xl:gap-0.5">
          {NAV.map((n) => (
            <NavLink
              key={n.key}
              to={n.to}
              className={({ isActive }) => {
                const active = isActive || (n.match && loc.pathname.startsWith(n.match) && n.match !== '/');
                return `whitespace-nowrap rounded-lg px-1.5 py-2 text-[13.5px] font-semibold transition 2xl:px-2.5 2xl:text-[14.5px] ${
                  active ? 'text-brand-700 bg-brand-50' : 'text-ink-soft hover:text-ink hover:bg-ink-bg'}`;
              }}
            >
              {t(n.key)}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1 xl:ml-2">
          <button
            type="button"
            onClick={toggle}
            className="hidden items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] font-bold uppercase text-ink-soft transition hover:bg-ink-bg sm:inline-flex"
            aria-label={lang === 'ru' ? 'Switch to English' : 'Переключить на русский'}
            title={lang === 'ru' ? 'English' : 'Русский'}
          >
            <IcGlobe width={18} height={18} />
            {lang}
          </button>

          <Link
            to="/compare"
            className="relative hidden rounded-lg p-2 text-ink-soft transition hover:bg-ink-bg hover:text-ink sm:block"
            aria-label={t('nav.compare')}
            title={t('nav.compare')}
          >
            <IcCompare />
            {compare.length > 0 && <Badge n={compare.length} />}
          </Link>

          <Link
            to="/saved"
            className="relative rounded-lg p-2 text-ink-soft transition hover:bg-ink-bg hover:text-ink"
            aria-label={t('nav.saved')}
            title={t('nav.saved')}
          >
            <IcHeart filled={saved.length > 0} className={saved.length ? 'text-brand-600' : ''} />
            {saved.length > 0 && <Badge n={saved.length} />}
          </Link>

          {status === 'in' ? (
            <div className="relative ml-1 hidden md:block" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenu((v) => !v)}
                aria-expanded={menu}
                className="flex items-center gap-2 rounded-xl2 border border-ink-line py-1.5 pl-1.5 pr-2.5 transition hover:border-ink-mute"
              >
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-50 text-[13px] font-extrabold text-brand-700">
                  {(user?.name || user?.email || '?').slice(0, 1).toUpperCase()}
                </span>
                <span className="max-w-[92px] truncate text-[13.5px] font-semibold">{user?.name}</span>
                <IcChevronDown width={15} height={15} className="text-ink-mute" />
              </button>
              {menu && (
                  <div className="absolute right-0 top-11 z-50 w-56 overflow-hidden rounded-xl2 border border-ink-line bg-white py-1 shadow-pop animate-pop-in">
                    <Link to="/account" className="block px-4 py-2.5 text-[14px] font-medium hover:bg-ink-bg">{t('auth.myAccount')}</Link>
                    <Link to="/account#listings" className="block px-4 py-2.5 text-[14px] font-medium hover:bg-ink-bg">{t('account.listings')}</Link>
                    <Link to="/saved" className="block px-4 py-2.5 text-[14px] font-medium hover:bg-ink-bg">{t('nav.saved')}</Link>
                    <Link to="/create" className="block px-4 py-2.5 text-[14px] font-medium hover:bg-ink-bg">{t('nav.addListing')}</Link>
                    {user?.role === 'admin' && (
                      <>
                        <div className="my-1 h-px bg-ink-line" />
                        <Link to="/admin" className="block px-4 py-2.5 text-[14px] font-semibold text-brand-700 hover:bg-ink-bg">
                          {lang === 'en' ? 'Moderation' : 'Модерация'}
                        </Link>
                      </>
                    )}
                    <div className="my-1 h-px bg-ink-line" />
                    <button type="button" onClick={signOut} className="block w-full px-4 py-2.5 text-left text-[14px] font-medium text-brand-700 hover:bg-ink-bg">
                      {t('auth.signOut')}
                    </button>
                  </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn-ghost btn-sm ml-1 hidden md:inline-flex">
              <IcUser width={16} height={16} />{t('auth.signIn')}
            </Link>
          )}

          <Link to="/create" className="btn-primary btn-sm ml-1 hidden lg:inline-flex">
            <IcPlus width={16} height={16} />{t('nav.addListing')}
          </Link>

          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-lg p-2 text-ink-soft transition hover:bg-ink-bg xl:hidden"
            aria-label={t('nav.menu')}
          >
            <IcMenu width={22} height={22} />
          </button>
        </div>
      </div>

      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-[1100] xl:hidden">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-0 flex h-full w-[86%] max-w-sm flex-col bg-white shadow-pop animate-pop-in">
            <div className="flex h-16 items-center justify-between border-b border-ink-line px-4">
              <Logo size={28} />
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 hover:bg-ink-bg" aria-label={t('nav.close')}>
                <IcClose width={22} height={22} />
              </button>
            </div>
            <form onSubmit={submit} className="border-b border-ink-line p-4">
              <div className="relative">
                <IcSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-mute" width={18} height={18} />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t('search.placeholderShort')}
                  className="field pl-9"
                />
              </div>
            </form>
            <nav className="flex-1 overflow-y-auto p-2">
              {NAV.map((n) => (
                <Link key={n.key} to={n.to} className="block rounded-xl2 px-4 py-3 text-[16px] font-semibold text-ink hover:bg-ink-bg">
                  {t(n.key)}
                </Link>
              ))}
              <div className="my-2 h-px bg-ink-line" />
              <Link to="/saved" className="block rounded-xl2 px-4 py-3 text-[16px] font-semibold text-ink hover:bg-ink-bg">
                {t('nav.saved')} {saved.length > 0 && <span className="text-brand-600">({saved.length})</span>}
              </Link>
              <Link to="/compare" className="block rounded-xl2 px-4 py-3 text-[16px] font-semibold text-ink hover:bg-ink-bg">
                {t('nav.compare')} {compare.length > 0 && <span className="text-brand-600">({compare.length})</span>}
              </Link>
              <div className="my-2 h-px bg-ink-line" />
              {status === 'in' ? (
                <>
                  <Link to="/account" className="block rounded-xl2 px-4 py-3 text-[16px] font-semibold text-ink hover:bg-ink-bg">
                    {t('auth.myAccount')}
                  </Link>
                  <Link to="/create" className="block rounded-xl2 px-4 py-3 text-[16px] font-semibold text-ink hover:bg-ink-bg">
                    {t('nav.addListing')}
                  </Link>
                  <button type="button" onClick={signOut} className="block w-full rounded-xl2 px-4 py-3 text-left text-[16px] font-semibold text-brand-700 hover:bg-ink-bg">
                    {t('auth.signOut')}
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="block rounded-xl2 px-4 py-3 text-[16px] font-semibold text-ink hover:bg-ink-bg">
                    {t('auth.signIn')}
                  </Link>
                  <Link to="/signup" className="block rounded-xl2 px-4 py-3 text-[16px] font-semibold text-brand-700 hover:bg-ink-bg">
                    {t('auth.signUp')}
                  </Link>
                </>
              )}
            </nav>
            <div className="border-t border-ink-line p-4">
              <button type="button" onClick={toggle} className="btn-ghost w-full">
                <IcGlobe width={18} height={18} />
                {lang === 'ru' ? 'English' : 'Русский'}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function Badge({ n }) {
  return (
    <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">
      {n}
    </span>
  );
}
