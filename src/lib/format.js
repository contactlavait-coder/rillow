const NBSP = ' ';

/** 12 400 000 ₽ — Russian grouping in both languages, since the currency is ₽. */
/**
 * Ambient locale for the formatters. Numbers are formatted in dozens of call
 * sites; threading `lang` through all of them is noise, so the I18nProvider
 * publishes the active language here instead.
 */
let FORMAT_LANG = 'ru';
export function setFormatLang(lang) { FORMAT_LANG = lang === 'en' ? 'en' : 'ru'; }

export function money(n, { compact = false, currency = true, lang = FORMAT_LANG } = {}) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  if (compact) return `${compactNum(n, lang)}${currency ? `${NBSP}₽` : ''}`;
  return `${Math.round(n).toLocaleString('ru-RU').replace(/\s/g, NBSP)}${currency ? `${NBSP}₽` : ''}`;
}

export function compactNum(n, lang = FORMAT_LANG) {
  const abs = Math.abs(n);
  const u = lang === 'en'
    ? { m: 'M', k: 'K' }
    : { m: 'млн', k: 'тыс.' };
  if (abs >= 1e6) {
    const v = n / 1e6;
    return `${(v >= 100 ? Math.round(v) : +v.toFixed(v >= 10 ? 1 : 2)).toLocaleString('ru-RU')}${NBSP}${u.m}`;
  }
  if (abs >= 1e3) return `${Math.round(n / 1e3).toLocaleString('ru-RU')}${NBSP}${u.k}`;
  return String(Math.round(n));
}

/** Map-pin label: short enough to fit on a marker. */
export function pinPrice(n, dealType, lang = 'ru') {
  if (dealType === 'rent') return `${Math.round(n / 1000)}${NBSP}${lang === 'en' ? 'K' : 'т'}`;
  if (n >= 1e6) {
    const v = n / 1e6;
    return `${(v >= 10 ? Math.round(v) : +v.toFixed(1)).toLocaleString('ru-RU')}${NBSP}${lang === 'en' ? 'M' : 'млн'}`;
  }
  return `${Math.round(n / 1e3)}${NBSP}${lang === 'en' ? 'K' : 'т'}`;
}

export function areaUnit(lang = FORMAT_LANG) { return lang === 'en' ? 'm²' : 'м²'; }

export function num(n, digits = 0) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return n.toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits })
    .replace(/\s/g, NBSP);
}

export function area(n, lang = 'ru') {
  return `${num(n, Number.isInteger(n) ? 0 : 1)}${NBSP}${lang === 'en' ? 'm²' : 'м²'}`;
}

const MONTHS_RU = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function dateShort(iso, lang = 'ru') {
  const d = new Date(iso);
  if (Number.isNaN(+d)) return iso;
  const m = lang === 'en' ? MONTHS_EN[d.getUTCMonth()] : MONTHS_RU[d.getUTCMonth()];
  return lang === 'en'
    ? `${m}${NBSP}${d.getUTCDate()}, ${d.getUTCFullYear()}`
    : `${d.getUTCDate()}${NBSP}${m}${NBSP}${d.getUTCFullYear()}`;
}

export function dateDay(iso, lang = 'ru') {
  const d = new Date(iso);
  const m = lang === 'en' ? MONTHS_EN[d.getUTCMonth()] : MONTHS_RU[d.getUTCMonth()];
  return lang === 'en' ? `${m} ${d.getUTCDate()}` : `${d.getUTCDate()} ${m}`;
}

/** Russian needs 3 plural forms; English needs 2. */
export function plural(n, formsRu, lang = 'ru', formsEn) {
  if (lang === 'en' && formsEn) return n === 1 ? formsEn[0] : formsEn[1];
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return formsRu[2];
  if (b > 1 && b < 5) return formsRu[1];
  if (b === 1) return formsRu[0];
  return formsRu[2];
}

export function roomsLabel(rooms, lang = 'ru') {
  if (rooms === 0) return lang === 'en' ? 'Studio' : 'Студия';
  return lang === 'en' ? `${rooms} rm` : `${rooms}-комн.`;
}

export function pct(n, digits = 1) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return `${n > 0 ? '+' : ''}${n.toFixed(digits).replace('.', ',')}%`;
}

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

/** Debounce that stays stable across renders when stored in a ref. */
export function debounce(fn, ms = 180) {
  let id;
  const wrapped = (...args) => {
    clearTimeout(id);
    id = setTimeout(() => fn(...args), ms);
  };
  wrapped.cancel = () => clearTimeout(id);
  return wrapped;
}
