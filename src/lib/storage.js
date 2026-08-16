/**
 * localStorage with guards. Private-mode Safari, disabled storage and quota
 * errors all throw; none of that should take the app down, so every access is
 * wrapped and falls back to an in-memory map for the session.
 */
const memory = new Map();

function ls() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const k = '__rl_probe__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readLS(key, fallback) {
  const store = ls();
  try {
    const raw = store ? store.getItem(key) : memory.get(key);
    if (raw === null || raw === undefined) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeLS(key, value) {
  const raw = JSON.stringify(value);
  const store = ls();
  try {
    if (store) store.setItem(key, raw);
    else memory.set(key, raw);
  } catch {
    memory.set(key, raw);
  }
}

export function removeLS(key) {
  const store = ls();
  try {
    if (store) store.removeItem(key);
  } catch { /* ignore */ }
  memory.delete(key);
}
