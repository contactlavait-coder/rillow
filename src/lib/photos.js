import manifest from '../data/photos.json';

/**
 * Attribution lookup for the Commons photography.
 *
 * CC BY and CC BY-SA both require credit at the point of use, so every gallery
 * that shows these images also shows who took them and under what licence.
 * User-uploaded photos and the drawn SVG library have no entry and return null.
 */
const INDEX = new Map((manifest.photos || []).map((p) => [`/img/photos/${p.file}`, p]));

export const photoCredit = (src) => INDEX.get(src) || null;

/** Unique credits for a set of image sources, in display order. */
export function creditsFor(sources = []) {
  const seen = new Set();
  const out = [];
  sources.forEach((src) => {
    const c = photoCredit(src);
    if (!c) return;
    const key = `${c.author}|${c.license}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(c);
  });
  return out;
}

export const photoCount = (manifest.photos || []).length;
