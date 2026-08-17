import { useCallback, useEffect, useRef, useState } from 'react';
import { IcArrowLeft, IcArrowRight, IcClose, IcGrid } from './Icons';
import { useI18n } from '../i18n';

export default function Gallery({ photos, plan, title }) {
  const { t } = useI18n();
  const all = plan ? [...photos, plan] : photos;
  const [idx, setIdx] = useState(0);
  const [open, setOpen] = useState(false);

  const trackRef = useRef(null);
  const touchX = useRef(null);

  const go = useCallback((d) => setIdx((i) => (i + d + all.length) % all.length), [all.length]);

  /** Keep the dots in step with however far the visitor has swiped. */
  const onTrackScroll = useCallback((e) => {
    const el = e.currentTarget;
    if (!el.clientWidth) return;
    const next = Math.round(el.scrollLeft / el.clientWidth);
    setIdx((cur) => (next !== cur && next >= 0 && next < all.length ? next : cur));
  }, [all.length]);

  /** Horizontal swipe inside the lightbox. 45px beats an accidental drag. */
  const onTouchStart = (e) => { touchX.current = e.changedTouches[0].clientX; };
  const onTouchEnd = (e) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1);
  };

  /** Closing the lightbox on a different photo should leave the track there. */
  useEffect(() => {
    if (open) return;
    const el = trackRef.current;
    if (!el || !el.clientWidth) return;
    const target = idx * el.clientWidth;
    if (Math.abs(el.scrollLeft - target) > 4) el.scrollTo({ left: target });
  }, [open, idx]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, go]);

  return (
    <>
      {/* Mobile: a real swipe track. Native scroll-snap rather than a JS
          carousel, so momentum, rubber-banding and accessibility come free and
          it stays smooth on low-end phones. */}
      <div
        ref={trackRef}
        onScroll={onTrackScroll}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-2xl sm:hidden"
      >
        {all.map((p, i) => (
          <button
            key={`m-${p}-${i}`}
            type="button"
            onClick={() => { setIdx(i); setOpen(true); }}
            className="relative aspect-[4/3] w-full shrink-0 snap-center overflow-hidden bg-ink-bg"
          >
            <img
              src={p}
              alt={i === 0 ? title : ''}
              loading={i === 0 ? 'eager' : 'lazy'}
              className="h-full w-full object-cover"
            />
          </button>
        ))}
      </div>

      {/* Desktop: the mosaic — big shot plus a 2x2 of the rest */}
      <div className="hidden gap-2 overflow-hidden rounded-2xl sm:grid sm:grid-cols-[1.6fr_1fr] sm:gap-2">
        <button
          type="button"
          onClick={() => { setIdx(0); setOpen(true); }}
          className="group relative overflow-hidden bg-ink-bg sm:h-[420px]"
        >
          <img src={all[0]} alt={title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
        </button>

        <div className="hidden grid-cols-2 grid-rows-2 gap-2 sm:grid">
          {all.slice(1, 5).map((p, i) => (
            <button
              key={p + i}
              type="button"
              onClick={() => { setIdx(i + 1); setOpen(true); }}
              className="group relative h-[206px] overflow-hidden bg-ink-bg"
            >
              <img src={p} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
              {i === 3 && all.length > 5 && (
                <span className="absolute inset-0 grid place-items-center bg-ink/55 text-[15px] font-bold text-white backdrop-blur-[2px]">
                  +{all.length - 5}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-2 flex items-center gap-2">
        <button type="button" onClick={() => { setIdx(0); setOpen(true); }} className="btn-ghost btn-sm">
          <IcGrid width={16} height={16} />
          {all.length} {t('listing.photos')}
        </button>
        <div className="ml-auto flex gap-1.5 sm:hidden">
          {all.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${i === idx ? 'w-4 bg-brand-600' : 'w-1.5 bg-ink-line'}`}
            />
          ))}
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-[2000] flex flex-col bg-ink/95 backdrop-blur-sm animate-pop-in">
          <div className="flex items-center justify-between px-4 py-3 text-white">
            <span className="text-[14px] font-semibold">
              {idx + 1} {t('listing.of')} {all.length}
            </span>
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 hover:bg-white/10" aria-label={t('nav.close')}>
              <IcClose width={24} height={24} />
            </button>
          </div>

          <div
            className="relative flex flex-1 items-center justify-center px-2 sm:px-16"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute left-2 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25 sm:left-4"
              aria-label={t('cta.back')}
            >
              <IcArrowLeft width={22} height={22} />
            </button>
            <img src={all[idx]} alt="" className="max-h-[76vh] w-auto max-w-full rounded-lg object-contain" />
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute right-2 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25 sm:right-4"
              aria-label={t('cta.more')}
            >
              <IcArrowRight width={22} height={22} />
            </button>
          </div>

          <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-4">
            {all.map((p, i) => (
              <button
                key={p + i}
                type="button"
                onClick={() => setIdx(i)}
                className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg ring-2 transition ${
                  i === idx ? 'ring-brand-600' : 'ring-transparent opacity-60 hover:opacity-100'}`}
              >
                <img src={p} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
