import { useMemo, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import ListingCard from '../components/ListingCard';
import { IcCheck, IcClose, IcDoc, IcEye, IcHeart, IcInfo, IcPlus, IcSearch, IcUser } from '../components/Icons';
import { useI18n } from '../i18n';
import { authMessage, useAuth } from '../lib/auth';
import { useStore } from '../lib/store';
import { geo } from '../lib/filters';
import { dateShort, money, num } from '../lib/format';

const TABS = ['overview', 'listings', 'profile', 'security'];

export default function Account() {
  const { t, lang } = useI18n();
  const { user, status, signOut, updateProfile, changePassword, isRealBackend } = useAuth();
  const { myListings, removeListing, saved, bookings, searches, notify } = useStore();
  const loc = useLocation();
  const [tab, setTab] = useState(loc.hash === '#listings' ? 'listings' : 'overview');

  const mine = useMemo(() => myListings, [myListings]);

  if (status === 'loading') {
    return <div className="container-r py-24"><div className="skel mx-auto h-8 w-56" /></div>;
  }
  if (status !== 'in') {
    return <Navigate to={`/login?next=${encodeURIComponent('/account')}`} replace />;
  }

  return (
    <div className="container-r py-10 pb-20">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand-50 text-[20px] font-extrabold text-brand-700">
            {(user.name || user.email).slice(0, 1).toUpperCase()}
          </span>
          <div>
            <h1 className="text-[26px] font-extrabold tracking-[-0.03em] sm:text-[32px]">
              {t('account.hello')}, {user.name}
            </h1>
            <p className="text-[14px] text-ink-mute">
              {user.email}
              {user.createdAt && ` · ${t('auth.memberSince')} ${dateShort(user.createdAt, lang)}`}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link to="/create" className="btn-primary"><IcPlus width={17} height={17} />{t('account.newListing')}</Link>
          <button type="button" onClick={signOut} className="btn-ghost">{t('auth.signOut')}</button>
        </div>
      </div>

      <div className="no-scrollbar mt-8 flex gap-1 overflow-x-auto border-b border-ink-line">
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`relative whitespace-nowrap px-4 py-3 text-[15px] font-bold transition ${
              tab === id ? 'text-brand-700' : 'text-ink-mute hover:text-ink'}`}
          >
            {t(`account.${id}`)}
            {id === 'listings' && mine.length > 0 && <span className="ml-1.5 text-[13px] text-ink-mute">{mine.length}</span>}
            {tab === id && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand-600" />}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tab === 'overview' && (
          <Overview
            mine={mine} saved={saved} bookings={bookings} searches={searches}
            isRealBackend={isRealBackend}
          />
        )}
        {tab === 'listings' && <MyListings mine={mine} onRemove={removeListing} notify={notify} />}
        {tab === 'profile' && <Profile user={user} updateProfile={updateProfile} notify={notify} />}
        {tab === 'security' && <Security changePassword={changePassword} notify={notify} isRealBackend={isRealBackend} />}
      </div>
    </div>
  );
}

function Stat({ icon: Icon, value, label, to }) {
  const inner = (
    <div className="rounded-2xl bg-white p-5 ring-1 ring-ink-line transition hover:shadow-card">
      <Icon width={20} height={20} className="text-brand-600" />
      <p className="mt-3 text-[26px] font-extrabold leading-none">{value}</p>
      <p className="mt-1.5 text-[13px] text-ink-mute">{label}</p>
    </div>
  );
  return to ? <Link to={to}>{inner}</Link> : inner;
}

function Overview({ mine, saved, bookings, searches, isRealBackend }) {
  const { t } = useI18n();
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={IcDoc} value={num(mine.length)} label={t('account.statsListings')} to="/account#listings" />
        <Stat icon={IcHeart} value={num(saved.length)} label={t('account.statsSaved')} to="/saved" />
        <Stat icon={IcEye} value={num(bookings.length)} label={t('account.statsViewings')} to="/saved#bookings" />
        <Stat icon={IcSearch} value={num(searches.length)} label={t('account.statsSearches')} to="/saved" />
      </div>

      <p className="mt-6 flex gap-2 rounded-2xl bg-ink-bg px-5 py-4 text-[13px] leading-relaxed text-ink-mute">
        <IcInfo width={16} height={16} className="mt-0.5 shrink-0" />
        {isRealBackend ? t('auth.realBackend') : t('auth.demoNotice')}
      </p>

      {mine.length > 0 && (
        <section className="mt-10">
          <h2 className="sec-title">{t('account.listings')}</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {mine.slice(0, 4).map((l) => <ListingCard key={l.id} l={l} compact />)}
          </div>
        </section>
      )}
    </>
  );
}

function MyListings({ mine, onRemove, notify }) {
  const { t, lang, f } = useI18n();
  if (!mine.length) {
    return (
      <div className="rounded-2xl bg-ink-bg/70 px-6 py-16 text-center">
        <p className="text-[19px] font-extrabold">{t('account.noListings')}</p>
        <p className="mx-auto mt-2 max-w-md text-[14.5px] text-ink-mute">{t('account.noListingsHint')}</p>
        <Link to="/create" className="btn-primary mt-6"><IcPlus width={17} height={17} />{t('account.newListing')}</Link>
      </div>
    );
  }
  return (
    <ul className="space-y-3">
      {mine.map((l) => (
        <li key={l.id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-ink-line">
          <img src={l.photos[0]} alt="" className="h-20 w-28 shrink-0 rounded-xl2 object-cover" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[16px] font-extrabold">
              {money(l.price)}
              {l.dealType === 'rent' && <span className="text-[12px] font-medium text-ink-mute">{t('card.perMonth')}</span>}
            </p>
            <p className="truncate text-[14px] text-ink-soft">{f(l, 'title')}</p>
            <p className="truncate text-[12.5px] text-ink-mute">{f(l, 'address')}</p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-ink-mute">
              <span className="inline-flex items-center gap-1 rounded bg-good/10 px-1.5 py-0.5 font-bold text-good">
                <IcCheck width={12} height={12} />{t('account.published')}
              </span>
              {dateShort(l.listedDate, lang)} · {l.id}
            </p>
          </div>
          <div className="flex gap-2">
            <Link to={`/listing/${l.slug}`} className="btn-ghost btn-sm">{t('saved.open')}</Link>
            <button
              type="button"
              className="btn-ghost btn-sm text-brand-700"
              onClick={() => {
                // eslint-disable-next-line no-alert
                if (window.confirm(t('account.confirmDelete'))) {
                  onRemove(l.id);
                  notify(t('account.deleteListing'));
                }
              }}
            >
              <IcClose width={15} height={15} />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Profile({ user, updateProfile, notify }) {
  const { t, lang } = useI18n();
  const [form, setForm] = useState({ name: user.name || '', phone: user.phone || '', city: user.city || '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateProfile(form);
      notify(t('account.saved'));
    } catch (err) {
      notify(authMessage(err.message, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="max-w-xl space-y-4 rounded-2xl bg-white p-6 ring-1 ring-ink-line">
      <div className="flex items-center gap-3">
        <IcUser width={20} height={20} className="text-brand-600" />
        <h2 className="text-[18px] font-extrabold">{t('account.profile')}</h2>
      </div>
      <div>
        <label className="label" htmlFor="pf-name">{t('auth.name')}</label>
        <input id="pf-name" className="field" value={form.name} onChange={set('name')} required />
      </div>
      <div>
        <label className="label" htmlFor="pf-email">{t('auth.email')}</label>
        <input id="pf-email" className="field bg-ink-bg" value={user.email} disabled />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="pf-phone">{t('auth.phone')}</label>
          <input id="pf-phone" type="tel" className="field" value={form.phone} onChange={set('phone')} />
        </div>
        <div>
          <label className="label" htmlFor="pf-city">{t('auth.city')}</label>
          <select id="pf-city" className="field" value={form.city} onChange={set('city')}>
            <option value="">—</option>
            {geo.map((c) => <option key={c.id} value={c.id}>{lang === 'en' ? c.en : c.ru}</option>)}
          </select>
        </div>
      </div>
      <button type="submit" disabled={busy} className="btn-primary">{t('account.saveChanges')}</button>
    </form>
  );
}

function Security({ changePassword, notify, isRealBackend }) {
  const { t, lang } = useI18n();
  const [form, setForm] = useState({ current: '', next: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await changePassword(form);
      setForm({ current: '', next: '' });
      notify(t('account.passwordChanged'));
    } catch (err) {
      notify(authMessage(err.message, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="max-w-xl space-y-4 rounded-2xl bg-white p-6 ring-1 ring-ink-line">
      <h2 className="text-[18px] font-extrabold">{t('account.security')}</h2>
      {!isRealBackend && (
        <div>
          <label className="label" htmlFor="sc-cur">{t('account.currentPassword')}</label>
          <input id="sc-cur" type="password" autoComplete="current-password" className="field"
            value={form.current} onChange={set('current')} required />
        </div>
      )}
      <div>
        <label className="label" htmlFor="sc-new">{t('account.newPassword')}</label>
        <input id="sc-new" type="password" autoComplete="new-password" className="field" minLength={8}
          value={form.next} onChange={set('next')} required />
        <p className="mt-1.5 text-[12.5px] text-ink-mute">{t('auth.passwordHint')}</p>
      </div>
      <button type="submit" disabled={busy} className="btn-primary">{t('account.changePassword')}</button>
    </form>
  );
}
