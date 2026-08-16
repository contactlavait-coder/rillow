import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import { IcCheck, IcInfo, IcShield } from '../components/Icons';
import { useI18n } from '../i18n';
import { authMessage, useAuth } from '../lib/auth';
import { useStore } from '../lib/store';
import { geo } from '../lib/filters';

/** Shared by /login and /signup — the two differ only in fields and copy. */
export default function Auth({ mode = 'signin' }) {
  const { t, lang } = useI18n();
  const { signIn, signUp, error, clearError, status, isRealBackend } = useAuth();
  const { notify } = useStore();
  const nav = useNavigate();
  const loc = useLocation();
  const isSignup = mode === 'signup';

  const [form, setForm] = useState({ email: '', password: '', password2: '', name: '', phone: '', city: '' });
  const [localError, setLocalError] = useState(null);
  const [busy, setBusy] = useState(false);

  const next = new URLSearchParams(loc.search).get('next') || '/account';

  useEffect(() => { clearError(); setLocalError(null); }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (status === 'in') nav(next, { replace: true }); }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setLocalError(null);
    if (isSignup && form.password !== form.password2) {
      setLocalError(t('auth.mismatch'));
      return;
    }
    setBusy(true);
    try {
      if (isSignup) await signUp(form);
      else await signIn(form);
      notify(isSignup ? t('auth.signUp') : t('auth.welcome'));
      nav(next, { replace: true });
    } catch {
      /* error surfaces through the auth context */
    } finally {
      setBusy(false);
    }
  };

  const shownError = localError || (error ? authMessage(error, lang) : null);

  return (
    <div className="container-r grid gap-10 py-12 lg:grid-cols-[minmax(0,420px)_1fr] lg:py-20">
      <div className="mx-auto w-full max-w-md lg:mx-0">
        <Link to="/" className="inline-block"><Logo size={30} /></Link>
        <h1 className="mt-8 text-[30px] font-extrabold tracking-[-0.03em]">
          {t(isSignup ? 'auth.signUpTitle' : 'auth.signInTitle')}
        </h1>
        <p className="mt-2 text-[15px] text-ink-mute">{t(isSignup ? 'auth.signUpSub' : 'auth.signInSub')}</p>

        <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
          {isSignup && (
            <div>
              <label className="label" htmlFor="au-name">{t('auth.name')}</label>
              <input id="au-name" className="field" autoComplete="name" value={form.name} onChange={set('name')} required />
            </div>
          )}

          <div>
            <label className="label" htmlFor="au-email">{t('auth.email')}</label>
            <input
              id="au-email" type="email" inputMode="email" autoComplete="email"
              className="field" value={form.email} onChange={set('email')} required
            />
          </div>

          <div>
            <label className="label" htmlFor="au-pass">{t('auth.password')}</label>
            <input
              id="au-pass" type="password" className="field"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              value={form.password} onChange={set('password')} required minLength={isSignup ? 8 : undefined}
            />
            {isSignup && <p className="mt-1.5 text-[12.5px] text-ink-mute">{t('auth.passwordHint')}</p>}
          </div>

          {isSignup && (
            <>
              <div>
                <label className="label" htmlFor="au-pass2">{t('auth.passwordAgain')}</label>
                <input id="au-pass2" type="password" className="field" autoComplete="new-password"
                  value={form.password2} onChange={set('password2')} required />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="au-phone">
                    {t('auth.phone')} <span className="font-normal text-ink-mute">({t('common.optional')})</span>
                  </label>
                  <input id="au-phone" type="tel" className="field" autoComplete="tel"
                    placeholder="+7 900 000-00-00" value={form.phone} onChange={set('phone')} />
                </div>
                <div>
                  <label className="label" htmlFor="au-city">
                    {t('auth.city')} <span className="font-normal text-ink-mute">({t('common.optional')})</span>
                  </label>
                  <select id="au-city" className="field" value={form.city} onChange={set('city')}>
                    <option value="">—</option>
                    {geo.map((c) => <option key={c.id} value={c.id}>{lang === 'en' ? c.en : c.ru}</option>)}
                  </select>
                </div>
              </div>
            </>
          )}

          {shownError && (
            <p role="alert" className="rounded-xl2 bg-brand-50 px-3.5 py-3 text-[13.5px] font-medium text-brand-800">
              {shownError}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary w-full">
            {t(isSignup ? 'auth.signUp' : 'auth.signIn')}
          </button>

          {isSignup && <p className="text-[12.5px] leading-relaxed text-ink-mute">{t('auth.agree')}</p>}
        </form>

        <p className="mt-6 text-[14.5px] text-ink-soft">
          {t(isSignup ? 'auth.haveAccount' : 'auth.noAccount')}{' '}
          <Link className="link font-semibold" to={isSignup ? `/login${loc.search}` : `/signup${loc.search}`}>
            {t(isSignup ? 'auth.signIn' : 'auth.signUp')}
          </Link>
        </p>

        <p className="mt-6 flex gap-2 rounded-xl2 bg-ink-bg px-3.5 py-3 text-[12.5px] leading-relaxed text-ink-mute">
          <IcInfo width={15} height={15} className="mt-0.5 shrink-0" />
          {isRealBackend ? t('auth.realBackend') : t('auth.demoNotice')}
        </p>
      </div>

      {/* value panel */}
      <div className="hidden lg:block">
        <div className="h-full rounded-3xl bg-gradient-to-br from-ink to-brand-900 p-10 text-white">
          <IcShield width={34} height={34} className="text-brand-300" />
          <h2 className="mt-6 text-[28px] font-extrabold leading-tight">{t('home.heroTitle')}</h2>
          <ul className="mt-8 space-y-4">
            {[
              t('home.valueProp1Text'),
              t('home.valueProp2Text'),
              t('home.valueProp3Text'),
              t('home.valueProp4Text'),
            ].map((line) => (
              <li key={line} className="flex gap-3 text-[15px] leading-relaxed text-white/80">
                <IcCheck width={19} height={19} className="mt-0.5 shrink-0 text-brand-300" />
                {line}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
