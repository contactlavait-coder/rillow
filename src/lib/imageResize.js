/**
 * Client-side image downscaling.
 *
 * Uploaded photos are stored in localStorage, which is a ~5MB budget for the
 * whole origin — a single modern phone photo would blow it. Everything is
 * re-encoded to a bounded JPEG before it is ever persisted.
 */
const MAX_W = 1280;
const MAX_H = 960;
const QUALITY = 0.72;

export function downscaleImage(file, { maxW = MAX_W, maxH = MAX_H, quality = QUALITY } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) {
      reject(new Error('unsupported-type'));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxW / img.width, maxH / img.height);
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
      try {
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch (e) {
        reject(e);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('decode-failed'));
    };
    img.src = url;
  });
}

/** Rough byte size of a data URL, for the storage budget warning. */
export const dataUrlBytes = (s) => Math.round(((s || '').length - (s || '').indexOf(',') - 1) * 0.75);
