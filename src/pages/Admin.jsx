import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { IcCheck, IcClose, IcShield } from '../components/Icons';
import { useI18n } from '../i18n';
import { useAuth } from '../lib/auth';
import { useStore } from '../lib/store';
import {
  checkIsAdmin, deleteListing, fetchContactMessages, fetchForReview, fetchProfiles,
  listingsAreRemote, markContactHandled, setListingStatus,
} from '../lib/listings/remote';
import { money } from '../lib/format';

/**
 * Moderation console.
 *
 * Access is checked twice on purpose. This component hides itself from
 * non-admins, but that is only cosmetic — the real gate is row-level security
 * in Postgres, which refuses to return other people's rows or accept a status
 * change no matter what the client asks for. Hiding a button is not security.
 */
export default function Admin() {
  const { lang } = useI18n();
  const { status, user } = useAuth();
  const { notify } = useStore();

  const [allowed, setAllowed] = useState(null); // null = still checking
  const [queue, setQueue] = useState([]);
  const [people, setPeople] = useState([]);
  const [inbox, setInbox] = useState([]);
  const [tab, setTab] = useState('queue');
  const [busy, setBusy] = useState('');

  const en = lang === 'en';

  const load = useCallback(async () => {
    try {
      const [q, p, m] = await Promise.all([fetchForReview(), fetchProfiles(), fetchContactMessages()]);
      setQueue(q);
      setPeople(p);
      setInbox(m);
    } catch {
      notify(en ? 'Could not load moderation data' : 'Не удалось загрузить данные', 'warn');
    }
  }, [en, notify]);

  useEffect(() => {
    if (status !== 'in') return;
    let alive = true;
    checkIsAdmin().then((ok) => {
      if (!alive) return;
      setAllowed(ok);
      if (ok) load();
    });
    return () => { alive = false; };
  }, [status, load]);

  if (status === 'loading') return null;
  if (status === 'out') return <Navigate to="/login" replace />;

  if (!listingsAreRemote()) {
    return (
      <div className="container-r py-16">
        <h1 className="text-[28px] font-extrabold tracking-[-0.03em]">
          {en ? 'Moderation' : 'Модерация'}
        </h1>
        <p className="mt-3 max-w-xl text-[15px] text-ink-mute">
          {en
            ? 'Moderation needs the Supabase backend. This build is running browser-only.'
            : 'Для модерации нужен бэкенд Supabase. Эта сборка работает только в браузере.'}
        </p>
      </div>
    );
  }

  if (allowed === null) {
    return <div className="container-r py-16 text-[15px] text-ink-mute">{en ? 'Checking access…' : 'Проверяем доступ…'}</div>;
  }

  if (!allowed) {
    return (
      <div className="container-r py-16">
        <h1 className="text-[28px] font-extrabold tracking-[-0.03em]">{en ? 'Not available' : 'Недоступно'}</h1>
        <p className="mt-3 text-[15px] text-ink-mute">
          {en ? 'This area is for Rillow moderators.' : 'Этот раздел — для модераторов Rillow.'}
        </p>
        <Link to="/" className="btn-ghost mt-6">{en ? 'Back home' : 'На главную'}</Link>
      </div>
    );
  }

  const act = async (id, fn, okMsg) => {
    setBusy(id);
    try {
      await fn();
      await load();
      notify(okMsg);
    } catch (e) {
      notify(e.message || (en ? 'Action failed' : 'Не удалось выполнить'), 'warn');
    } finally {
      setBusy('');
    }
  };

  const approve = (id) => act(id, () => setListingStatus(id, 'active'), en ? 'Approved' : 'Одобрено');
  const reject = (id) => {
    const reason = window.prompt(en ? 'Reason for rejection (shown to the seller):' : 'Причина отклонения (видна продавцу):');
    if (reason === null) return;
    act(id, () => setListingStatus(id, 'rejected', reason), en ? 'Rejected' : 'Отклонено');
  };
  const remove = (id) => act(id, () => deleteListing(id), en ? 'Deleted' : 'Удалено');

  return (
    <div className="container-r py-10 pb-20">
      <div className="flex items-center gap-2.5">
        <IcShield width={22} height={22} className="text-brand-700" />
        <h1 className="text-[28px] font-extrabold tracking-[-0.03em] sm:text-[34px]">
          {en ? 'Moderation' : 'Модерация'}
        </h1>
      </div>
      <p className="mt-2 text-[14.5px] text-ink-mute">
        {en ? 'Signed in as' : 'Вы вошли как'} {user?.email}
      </p>

      <div className="mt-7 flex gap-2 border-b border-ink-line">
        {[
          ['queue', en ? `Listings to review (${queue.length})` : `На проверке (${queue.length})`],
          ['people', en ? `Signups (${people.length})` : `Регистрации (${people.length})`],
          ['inbox', en
            ? `Messages (${inbox.filter((m) => !m.handled).length})`
            : `Сообщения (${inbox.filter((m) => !m.handled).length})`],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`-mb-px border-b-2 px-1 pb-3 text-[15px] font-semibold transition ${
              tab === id ? 'border-brand-600 text-ink' : 'border-transparent text-ink-mute hover:text-ink'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'queue' && (
        <div className="mt-6 space-y-3">
          {queue.length === 0 && (
            <p className="text-[15px] text-ink-mute">{en ? 'Nothing waiting. ' : 'Ничего нет на проверке. '}</p>
          )}
          {queue.map((l) => (
            <div key={l.id} className="flex flex-col gap-4 rounded-xl2 border border-ink-line p-4 sm:flex-row sm:items-center">
              {l.photos?.[0]?.src && (
                <img src={l.photos[0].src} alt="" className="h-24 w-full rounded-lg object-cover sm:w-36" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15.5px] font-bold">{l.title || l.address || l.id}</p>
                <p className="mt-0.5 truncate text-[13.5px] text-ink-mute">
                  {[l.district, l.street, l.houseNo].filter(Boolean).join(', ')}
                </p>
                <p className="mt-1 text-[14px] font-semibold">{l.price ? money(l.price) : '—'}</p>
                <span className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-[12px] font-bold ${
                  l.moderation?.status === 'rejected'
                    ? 'bg-brand-50 text-brand-700'
                    : 'bg-ink-bg text-ink-soft'}`}
                >
                  {l.moderation?.status}
                </span>
                {l.moderation?.rejectedReason && (
                  <p className="mt-1 text-[12.5px] text-ink-mute">{l.moderation.rejectedReason}</p>
                )}
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button type="button" disabled={busy === l.id} onClick={() => approve(l.id)} className="btn-primary btn-sm">
                  <IcCheck width={15} height={15} />{en ? 'Approve' : 'Одобрить'}
                </button>
                <button type="button" disabled={busy === l.id} onClick={() => reject(l.id)} className="btn-ghost btn-sm">
                  <IcClose width={15} height={15} />{en ? 'Reject' : 'Отклонить'}
                </button>
                <button type="button" disabled={busy === l.id} onClick={() => remove(l.id)} className="btn-ghost btn-sm text-brand-700">
                  {en ? 'Delete' : 'Удалить'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'people' && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[14px]">
            <thead className="border-b border-ink-line text-[12.5px] uppercase tracking-wider text-ink-mute">
              <tr>
                <th className="py-2.5 pr-4 font-bold">{en ? 'Name' : 'Имя'}</th>
                <th className="py-2.5 pr-4 font-bold">Email</th>
                <th className="py-2.5 pr-4 font-bold">{en ? 'Phone' : 'Телефон'}</th>
                <th className="py-2.5 pr-4 font-bold">{en ? 'City' : 'Город'}</th>
                <th className="py-2.5 pr-4 font-bold">{en ? 'Joined' : 'Регистрация'}</th>
              </tr>
            </thead>
            <tbody>
              {people.map((p) => (
                <tr key={p.id} className="border-b border-ink-line/60">
                  <td className="py-2.5 pr-4 font-medium">{p.name || '—'}</td>
                  <td className="py-2.5 pr-4">
                    <a href={`mailto:${p.email}`} className="text-brand-700 hover:underline">{p.email || '—'}</a>
                  </td>
                  <td className="py-2.5 pr-4">
                    {p.phone ? <a href={`tel:${p.phone}`} className="hover:underline">{p.phone}</a> : '—'}
                  </td>
                  <td className="py-2.5 pr-4">{p.city || '—'}</td>
                  <td className="py-2.5 pr-4 text-ink-mute">
                    {p.created_at ? new Date(p.created_at).toLocaleDateString(en ? 'en-GB' : 'ru-RU') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'inbox' && (
        <div className="mt-6 space-y-3">
          {inbox.length === 0 && (
            <p className="text-[15px] text-ink-mute">{en ? 'No messages yet.' : 'Сообщений пока нет.'}</p>
          )}
          {inbox.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl2 border p-4 ${m.handled ? 'border-ink-line opacity-60' : 'border-ink-line'}`}
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-[15px] font-bold">{m.name || (en ? 'Anonymous' : 'Аноним')}</span>
                {m.email && <a href={`mailto:${m.email}`} className="text-[13.5px] text-brand-700 hover:underline">{m.email}</a>}
                {m.phone && <a href={`tel:${m.phone}`} className="text-[13.5px] text-ink-soft hover:underline">{m.phone}</a>}
                {m.topic && <span className="rounded-full bg-ink-bg px-2 py-0.5 text-[12px] font-semibold text-ink-soft">{m.topic}</span>}
                <span className="ml-auto text-[12.5px] text-ink-mute">
                  {new Date(m.created_at).toLocaleString(en ? 'en-GB' : 'ru-RU')}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-[14.5px] leading-snug">{m.message}</p>
              <button
                type="button"
                disabled={busy === m.id}
                onClick={() => act(m.id, () => markContactHandled(m.id, !m.handled), en ? 'Updated' : 'Обновлено')}
                className="btn-ghost btn-sm mt-3"
              >
                {m.handled
                  ? (en ? 'Mark unhandled' : 'Вернуть в работу')
                  : (en ? 'Mark handled' : 'Отметить обработанным')}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
