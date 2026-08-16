/**
 * Browser-only auth provider.
 *
 * Used when no Supabase project is configured. Passwords are never stored in
 * clear text: each account gets a random salt and a PBKDF2-SHA256 derivation at
 * 150k iterations via WebCrypto, which is what a server would do. That does not
 * make browser-only storage equivalent to a real backend — anyone with access to
 * the device can read the store — and the UI says so.
 */
import { readLS, writeLS } from '../storage';

const USERS = 'rillow.auth.users';
const SESSION = 'rillow.auth.session';
const ITERATIONS = 150_000;
const SESSION_DAYS = 30;

const enc = new TextEncoder();
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const randomHex = (bytes = 16) => toHex(crypto.getRandomValues(new Uint8Array(bytes)));

async function derive(password, saltHex) {
  const salt = Uint8Array.from(saltHex.match(/.{2}/g).map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' }, key, 256,
  );
  return toHex(bits);
}

/** Constant-time-ish comparison; the strings are equal length hex digests. */
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const normEmail = (e) => (e || '').trim().toLowerCase();
const publicUser = (u) => ({
  id: u.id, email: u.email, name: u.name, phone: u.phone || '',
  city: u.city || '', role: u.role || 'user', createdAt: u.createdAt,
});

export const localProvider = {
  id: 'local',
  label: 'browser',

  async getSession() {
    const s = readLS(SESSION, null);
    if (!s || !s.userId || (s.expires && Date.now() > s.expires)) return null;
    const users = readLS(USERS, []);
    const u = users.find((x) => x.id === s.userId);
    return u ? publicUser(u) : null;
  },

  async signUp({ email, password, name, phone, city }) {
    const mail = normEmail(email);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(mail)) throw new Error('invalid-email');
    if (!password || password.length < 8) throw new Error('weak-password');
    const users = readLS(USERS, []);
    if (users.some((u) => u.email === mail)) throw new Error('email-taken');

    const salt = randomHex(16);
    const hash = await derive(password, salt);
    const user = {
      id: `u-${randomHex(8)}`,
      email: mail,
      name: (name || '').trim() || mail.split('@')[0],
      phone: phone || '',
      city: city || '',
      role: 'user',
      salt,
      hash,
      createdAt: new Date().toISOString(),
    };
    writeLS(USERS, [...users, user]);
    writeLS(SESSION, { userId: user.id, expires: Date.now() + SESSION_DAYS * 86400000 });
    return publicUser(user);
  },

  async signIn({ email, password }) {
    const mail = normEmail(email);
    const users = readLS(USERS, []);
    const u = users.find((x) => x.email === mail);
    // Derive regardless of whether the account exists so timing does not leak it.
    const salt = u ? u.salt : randomHex(16);
    const hash = await derive(password || '', salt);
    if (!u || !safeEqual(hash, u.hash)) throw new Error('bad-credentials');
    writeLS(SESSION, { userId: u.id, expires: Date.now() + SESSION_DAYS * 86400000 });
    return publicUser(u);
  },

  async signOut() {
    writeLS(SESSION, null);
  },

  async updateProfile(patch) {
    const s = readLS(SESSION, null);
    if (!s?.userId) throw new Error('not-authenticated');
    const users = readLS(USERS, []);
    const idx = users.findIndex((u) => u.id === s.userId);
    if (idx < 0) throw new Error('not-authenticated');
    const allowed = ['name', 'phone', 'city'];
    allowed.forEach((k) => { if (patch[k] !== undefined) users[idx][k] = patch[k]; });
    writeLS(USERS, users);
    return publicUser(users[idx]);
  },

  async changePassword({ current, next }) {
    const s = readLS(SESSION, null);
    if (!s?.userId) throw new Error('not-authenticated');
    if (!next || next.length < 8) throw new Error('weak-password');
    const users = readLS(USERS, []);
    const idx = users.findIndex((u) => u.id === s.userId);
    if (idx < 0) throw new Error('not-authenticated');
    const check = await derive(current || '', users[idx].salt);
    if (!safeEqual(check, users[idx].hash)) throw new Error('bad-credentials');
    const salt = randomHex(16);
    users[idx].salt = salt;
    users[idx].hash = await derive(next, salt);
    writeLS(USERS, users);
    return true;
  },
};
