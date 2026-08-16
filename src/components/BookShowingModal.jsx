import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { IcCheck, IcClose, IcUser, IcVideo } from './Icons';
import { useI18n } from '../i18n';
import { useStore } from '../lib/store';
import { specById } from '../lib/filters';
import { dateDay, money } from '../lib/format';

const SLOTS = ['09:30', '11:00', '12:30', '14:00', '15:30', '17:00', '18:30', '20:00'];

function nextDays(n = 10) {
  const out = [];
  const base = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(base.getTime() + i * 86400000);
    out.push({ iso: d.toISOString().slice(0, 10), date: d, offset: i });
  }
  return out;
}

export default function BookShowingModal({ listing, specialist, open, onClose }) {
  const { t, lang, f } = useI18n();
  const { addBooking, notify } = useStore();
  const [mode, setMode] = useState('inPerson');
  const [day, setDay] = useState(null);
  const [time, setTime] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', comment: '' });
  const [done, setDone] = useState(false);

  const days = useMemo(() => nextDays(10), []);
  const spec = specialist || (listing ? specById.get(listing.specialistId) : null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);

  useEffect(() => {
    if (open) { setDone(false); setDay(null); setTime(null); }
  }, [open]);

  if (!open) return null;

  const canSubmit = day && time && form.name.trim().length > 1 && form.phone.trim().length > 5;

  const submit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    addBooking({
      listingId: listing?.id || null,
      listingSlug: listing?.slug || null,
      listingTitle: listing ? f(listing, 'title') : null,
      listingAddress: listing ? f(listing, 'address') : null,
      listingPhoto: listing?.photos?.[0] || null,
      price: listing?.price || null,
      dealType: listing?.dealType || null,
      specialistId: spec?.id || null,
      specialistName: spec?.name || null,
      date: day.iso,
      time,
      mode,
      ...form,
    });
    notify(t('book.done'));
    setDone(true);
  };

  const dayLabel = (d) => {
    if (d.offset === 0) return t('book.today');
    if (d.offset === 1) return t('book.tomorrow');
    return dateDay(d.iso, lang);
  };

  return (
    <div className="fixed inset-0 z-[2000] flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('book.title')}
        className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-pop animate-pop-in sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-ink-line px-5 py-4">
          <div>
            <h2 className="text-[20px] font-extrabold">{done ? t('book.done') : t('book.title')}</h2>
            {!done && <p className="mt-1 text-[13px] leading-snug text-ink-mute">{t('book.subtitle')}</p>}
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-ink-bg" aria-label={t('nav.close')}>
            <IcClose />
          </button>
        </div>

        {done ? (
          <div className="px-5 py-8 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-good/12 text-good">
              <IcCheck width={30} height={30} />
            </span>
            <p className="mt-4 text-[17px] font-bold">
              {day && dateDay(day.iso, lang)}, {time}
            </p>
            <p className="mt-1.5 text-[14px] text-ink-mute">
              {t('book.doneText')} ~{spec?.responseMin || 10} {t('book.min')}
            </p>
            {spec && (
              <div className="mt-5 inline-flex items-center gap-3 rounded-xl2 bg-ink-bg px-4 py-3">
                <img src={spec.photo} alt="" className="h-10 w-10 rounded-full object-cover" />
                <div className="text-left">
                  <p className="text-[14px] font-bold">{spec.name}</p>
                  <p className="text-[12.5px] text-ink-mute">{t('spec.salary')}</p>
                </div>
              </div>
            )}
            <div className="mt-6 flex gap-3">
              <Link to="/saved#bookings" className="btn-ghost flex-1" onClick={onClose}>{t('book.myBookings')}</Link>
              <button type="button" onClick={onClose} className="btn-primary flex-1">{t('nav.close')}</button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
              {listing && (
                <div className="flex gap-3 rounded-xl2 bg-ink-bg p-3">
                  <img src={listing.photos[0]} alt="" className="h-14 w-18 w-[72px] shrink-0 rounded-lg object-cover" />
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-bold">{money(listing.price)}
                      {listing.dealType === 'rent' && <span className="text-[12px] font-medium text-ink-mute">{t('card.perMonth')}</span>}
                    </p>
                    <p className="truncate text-[13px] text-ink-soft">{f(listing, 'title')}</p>
                    <p className="truncate text-[12px] text-ink-mute">{f(listing, 'address')}</p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                {[['inPerson', IcUser, t('book.inPerson')], ['online', IcVideo, t('book.online')]].map(([id, Icon, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMode(id)}
                    className={`flex items-center justify-center gap-2 rounded-xl2 border px-3 py-2.5 text-[14px] font-semibold transition ${
                      mode === id ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-ink-line text-ink-soft hover:border-ink-mute'}`}
                  >
                    <Icon width={17} height={17} />{label}
                  </button>
                ))}
              </div>

              <div>
                <p className="label">{t('book.date')}</p>
                <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                  {days.map((d) => (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => setDay(d)}
                      className={`shrink-0 rounded-xl2 border px-3 py-2 text-center transition ${
                        day?.iso === d.iso ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-ink-line hover:border-ink-mute'}`}
                    >
                      <span className="block text-[13px] font-bold">{dayLabel(d)}</span>
                      <span className="block text-[11px] text-ink-mute">
                        {d.date.toLocaleDateString(lang === 'en' ? 'en-GB' : 'ru-RU', { weekday: 'short' })}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="label">{t('book.time')}</p>
                <div className="grid grid-cols-4 gap-2">
                  {SLOTS.map((s, i) => {
                    // A couple of slots per day are already taken — it reads as a real calendar.
                    const busy = day ? (day.offset + i) % 7 === 0 : false;
                    return (
                      <button
                        key={s}
                        type="button"
                        disabled={!day || busy}
                        onClick={() => setTime(s)}
                        className={`rounded-lg border px-2 py-2 text-[13.5px] font-semibold transition disabled:opacity-35 ${
                          time === s ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-ink-line hover:border-ink-mute'}`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
                {!day && <p className="mt-2 text-[12.5px] text-ink-mute">{t('book.noSlots')}</p>}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="bk-name">{t('book.name')}</label>
                  <input id="bk-name" className="field" required value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="bk-phone">{t('book.phone')}</label>
                  <input id="bk-phone" className="field" required type="tel" placeholder="+7 900 000-00-00"
                    value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="bk-email">{t('book.email')}</label>
                <input id="bk-email" className="field" type="email" value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="bk-comment">{t('book.comment')}</label>
                <textarea id="bk-comment" rows={3} className="field resize-none" placeholder={t('book.commentPh')}
                  value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} />
              </div>
            </div>

            <div className="border-t border-ink-line px-5 py-4">
              <button type="submit" disabled={!canSubmit} className="btn-primary w-full">{t('book.confirm')}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
