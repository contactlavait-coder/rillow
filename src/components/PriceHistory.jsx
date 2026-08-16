import { useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { dateShort, money } from '../lib/format';
import { IcTrend, IcTrendDown } from './Icons';

/**
 * Single-series step chart: a listing's asking price over time.
 * One series, so no legend — the section title names it. Direct labels on the
 * first and last points only; everything else lives in the hover crosshair.
 */
const W = 720;
const H = 220;
const PAD = { t: 26, r: 78, b: 30, l: 12 };

export default function PriceHistory({ listing, className = '' }) {
  const { t, lang } = useI18n();
  const svgRef = useRef(null);
  const [hover, setHover] = useState(null);

  const history = listing.priceHistory;
  const today = { date: '2026-08-16', price: listing.price, event: 'now', from: null };
  const pts = useMemo(() => {
    const rows = [...history];
    if (rows[rows.length - 1].price !== listing.price || rows[rows.length - 1].date !== today.date) rows.push(today);
    const xs = rows.map((r) => +new Date(r.date));
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs) || minX + 1;
    const ys = rows.map((r) => r.price);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const spanY = maxY - minY || maxY * 0.1 || 1;
    const pad = spanY * 0.28;
    const lo = minY - pad;
    const hi = maxY + pad;
    return rows.map((r, i) => ({
      ...r,
      i,
      x: PAD.l + ((+new Date(r.date) - minX) / (maxX - minX || 1)) * (W - PAD.l - PAD.r),
      y: PAD.t + (1 - (r.price - lo) / (hi - lo)) * (H - PAD.t - PAD.b),
    }));
  }, [history, listing.price]); // eslint-disable-line react-hooks/exhaustive-deps

  // Step path: price holds flat until the day it changes.
  const path = pts.reduce((d, p, i) => (i === 0 ? `M${p.x},${p.y}` : `${d} L${p.x},${pts[i - 1].y} L${p.x},${p.y}`), '');
  const areaPath = `${path} L${pts[pts.length - 1].x},${H - PAD.b} L${pts[0].x},${H - PAD.b} Z`;

  const first = pts[0];
  const last = pts[pts.length - 1];
  const delta = last.price - first.price;
  const deltaPct = first.price ? (delta / first.price) * 100 : 0;
  // A chart of one unchanging value is decoration, not information.
  const flat = history.length < 2 && delta === 0;

  const onMove = (e) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    let nearest = pts[0];
    for (const p of pts) if (Math.abs(p.x - x) < Math.abs(nearest.x - x)) nearest = p;
    setHover(nearest);
  };

  const eventLabel = (e) => {
    if (e === 'listed') return lang === 'en' ? 'Listed' : 'Опубликовано';
    if (e === 'increase') return lang === 'en' ? 'Price raised' : 'Цена повышена';
    if (e === 'now') return lang === 'en' ? 'Current price' : 'Текущая цена';
    return lang === 'en' ? 'Price cut' : 'Цена снижена';
  };

  return (
    <div className={className}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-bold ${
            delta < 0 ? 'bg-good/10 text-good' : delta > 0 ? 'bg-warn/10 text-warn' : 'bg-ink-bg text-ink-soft'}`}
        >
          {delta < 0 ? <IcTrendDown width={15} height={15} /> : <IcTrend width={15} height={15} />}
          {delta === 0
            ? (lang === 'en' ? 'Price unchanged' : 'Цена не менялась')
            : `${delta > 0 ? '+' : '−'}${money(Math.abs(delta), { compact: true })} (${deltaPct > 0 ? '+' : '−'}${Math.abs(deltaPct).toFixed(1)}%)`}
        </div>
        <span className="text-[13px] text-ink-mute">
          {listing.daysOnMarket} {t('card.daysOnMarket')} · {history.length} {lang === 'en' ? 'records' : 'записей'}
        </span>
      </div>

      {flat ? (
        <div className="rounded-xl2 bg-ink-bg/50 px-5 py-6 ring-1 ring-ink-line">
          <p className="text-[15px] font-bold text-ink">
            {lang === 'en'
              ? `Listed at ${money(first.price)} and never repriced.`
              : `Опубликовано по цене ${money(first.price)}, цена не менялась.`}
          </p>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-mute">
            {lang === 'en'
              ? `${listing.daysOnMarket} days on the market at the same asking price. There is nothing else to plot — we show the record rather than a chart of one point.`
              : `${listing.daysOnMarket} дней в продаже по одной и той же цене. Строить график не из чего — показываем запись, а не диаграмму из одной точки.`}
          </p>
        </div>
      ) : (
      <div className="relative overflow-hidden rounded-xl2 bg-ink-bg/50 ring-1 ring-ink-line">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          role="img"
          aria-label={`${t('listing.history')} — ${listing.id}`}
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id="phFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#E4002B" stopOpacity=".16" />
              <stop offset="1" stopColor="#E4002B" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* recessive baseline */}
          <line x1={PAD.l} y1={H - PAD.b} x2={W - PAD.r + 40} y2={H - PAD.b} stroke="#E4E8EE" strokeWidth="1" />

          <path d={areaPath} fill="url(#phFill)" />
          <path d={path} fill="none" stroke="#E4002B" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

          {pts.map((p) => (
            <g key={`${p.date}-${p.i}`}>
              <circle cx={p.x} cy={p.y} r="5" fill="#fff" stroke="#E4002B" strokeWidth="2" />
              {p.event !== 'listed' && p.event !== 'now' && (
                <circle cx={p.x} cy={p.y} r="9" fill="none" stroke="#E4002B" strokeWidth="1" opacity=".28" />
              )}
            </g>
          ))}

          {/* direct labels: first and last only */}
          <text x={first.x} y={first.y - 14} fontSize="12" fontWeight="600" fill="#6B7787">
            {money(first.price, { compact: true })}
          </text>
          <text x={last.x + 10} y={last.y + 4} fontSize="13" fontWeight="700" fill="#0E1420">
            {money(last.price, { compact: true })}
          </text>

          {hover && (
            <g pointerEvents="none">
              <line x1={hover.x} y1={PAD.t - 8} x2={hover.x} y2={H - PAD.b} stroke="#0E1420" strokeWidth="1" strokeDasharray="3 3" opacity=".35" />
              <circle cx={hover.x} cy={hover.y} r="6" fill="#E4002B" stroke="#fff" strokeWidth="2" />
            </g>
          )}
        </svg>

        {hover && (
          <div
            className="pointer-events-none absolute top-2 rounded-lg bg-ink px-3 py-2 text-white shadow-pop"
            style={{ left: `min(calc(${(hover.x / W) * 100}% + 10px), calc(100% - 190px))` }}
          >
            <p className="text-[13px] font-bold">{money(hover.price)}</p>
            <p className="text-[11.5px] text-white/70">{dateShort(hover.date, lang)} · {eventLabel(hover.event)}</p>
          </div>
        )}
      </div>
      )}

      {/* table view — same data, keyboard and screen-reader friendly */}
      <div className="mt-4 overflow-hidden rounded-xl2 ring-1 ring-ink-line">
        <table className="w-full text-left text-[13.5px]">
          <thead className="bg-ink-bg text-[12px] uppercase tracking-wide text-ink-mute">
            <tr>
              <th className="px-3 py-2 font-bold">{lang === 'en' ? 'Date' : 'Дата'}</th>
              <th className="px-3 py-2 font-bold">{lang === 'en' ? 'Event' : 'Событие'}</th>
              <th className="px-3 py-2 text-right font-bold">{lang === 'en' ? 'Price' : 'Цена'}</th>
              <th className="px-3 py-2 text-right font-bold">{lang === 'en' ? 'Change' : 'Изменение'}</th>
            </tr>
          </thead>
          <tbody>
            {[...history].reverse().map((h, i) => {
              const ch = h.from ? h.price - h.from : 0;
              return (
                <tr key={`${h.date}-${i}`} className="border-t border-ink-line">
                  <td className="px-3 py-2.5 text-ink-soft">{dateShort(h.date, lang)}</td>
                  <td className="px-3 py-2.5">{eventLabel(h.event)}</td>
                  <td className="px-3 py-2.5 text-right font-semibold">{money(h.price)}</td>
                  <td className={`px-3 py-2.5 text-right font-semibold ${ch < 0 ? 'text-good' : ch > 0 ? 'text-warn' : 'text-ink-mute'}`}>
                    {ch ? `${ch > 0 ? '+' : '−'}${money(Math.abs(ch), { compact: true })}` : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
