import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { localProvider } from './localProvider';
import { isSupabaseConfigured, supabaseProvider } from './supabaseProvider';

/**
 * One auth surface, two backends.
 *
 * If a Supabase project is configured at build time the app uses it and accounts
 * are real and cross-device. Otherwise it falls back to the browser-only
 * provider so the demo works anywhere, and `provider` tells the UI which one is
 * live so it can be honest about it.
 */
const AuthCtx = createContext(null);

const provider = isSupabaseConfigured() ? supabaseProvider : localProvider;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | out | in
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    let unsubscribe;
    (async () => {
      try {
        const u = await provider.getSession();
        if (!alive) return;
        setUser(u);
        setStatus(u ? 'in' : 'out');
      } catch {
        if (alive) setStatus('out');
      }
      if (provider.onChange) {
        try {
          unsubscribe = await provider.onChange((u) => {
            if (!alive) return;
            setUser(u);
            setStatus(u ? 'in' : 'out');
          });
        } catch { /* provider without live updates */ }
      }
    })();
    return () => { alive = false; unsubscribe?.(); };
  }, []);

  const run = useCallback(async (fn) => {
    setError(null);
    try {
      const u = await fn();
      if (u) { setUser(u); setStatus('in'); }
      return u;
    } catch (e) {
      setError(e.message || 'auth-failed');
      throw e;
    }
  }, []);

  const value = useMemo(() => ({
    user,
    status,
    error,
    clearError: () => setError(null),
    providerId: provider.id,
    isRealBackend: provider.id === 'supabase',
    signUp: (payload) => run(() => provider.signUp(payload)),
    signIn: (payload) => run(() => provider.signIn(payload)),
    signOut: async () => {
      await provider.signOut();
      setUser(null);
      setStatus('out');
    },
    updateProfile: (patch) => run(() => provider.updateProfile(patch)),
    changePassword: (payload) => provider.changePassword(payload),
  }), [user, status, error, run]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

/** Human-readable message for an auth error code, in the active language. */
export function authMessage(code, lang) {
  const ru = {
    'invalid-email': 'Проверьте адрес электронной почты.',
    'weak-password': 'Пароль должен быть не короче 8 символов.',
    'email-taken': 'Аккаунт с такой почтой уже существует.',
    'bad-credentials': 'Неверная почта или пароль.',
    'not-authenticated': 'Войдите в аккаунт, чтобы продолжить.',
    'confirm-email': 'Мы отправили письмо для подтверждения адреса.',
    'auth-failed': 'Не удалось выполнить вход. Попробуйте ещё раз.',
  };
  const en = {
    'invalid-email': 'Check the email address.',
    'weak-password': 'Password must be at least 8 characters.',
    'email-taken': 'An account with that email already exists.',
    'bad-credentials': 'Wrong email or password.',
    'not-authenticated': 'Sign in to continue.',
    'confirm-email': 'We sent a confirmation email — check your inbox.',
    'auth-failed': 'Sign-in failed. Please try again.',
  };
  const dict = lang === 'en' ? en : ru;
  return dict[code] || dict['auth-failed'];
}
