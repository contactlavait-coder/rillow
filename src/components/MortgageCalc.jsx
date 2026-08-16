import { useMemo, useState } from 'react';
import { useI18n } from '../i18n';
import { PROGRAMS, schedule, summarise } from '../lib/mortgage';
import { money, num } from '../lib/format';
import { IcInfo } from './Icons';

/* Two-series categorical pair, validated for CVD in light and dark. */
const C_PRINCIPAL = '#E4002B';
const C_INTEREST = '#5B6BD6';

function Slider({ label, value, onChange, min, max, step, format }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label className="label mb-0">{label}</label>
        <span className="text-[15px] font-bold tabular-nums">{format(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full"
        aria-label={label}
      />
    </div>
  );
}

/** Stacked bars: principal vs interest paid each year. Legend + hover tooltip. */
function ScheduleChart({ rows }) {
  const { t, lang } = useI18n();
  const [hover, setHover] = useState(null);
  if (!rows.length) return null;

  const W = 720;
  const H = 200;
  const PAD = { t: 12, r: 8, b: 26, l: 8 };
  const max = Math.max(...rows.map((r) => r.principal + r.interest));
  const bw = (W - PAD.l - PAD.r) / rows.length;
  const inner = Math.max(4, Math.min(28, bw - 6));

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-4 text-[13px]">
        {[[C_PRINCIPAL, t('mortgage.principal')], [C_INTEREST, t('mortgage.interest')]].map(([c, label]) => (
          <span key={label} className="inline-flex items-center gap-2 text-ink-soft">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: c }} />
            {label}
          </span>
        ))}
        <span className="ml-auto text-[12px] text-ink-mute">
          {lang === 'en' ? 'per year, max' : 'в год, максимум'} {money(max, { compact: true })}
        </span>
      </div>

      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('mortgage.schedule')}>
          <line x1={PAD.l} y1={H - PAD.b} x2={W - PAD.r} y2={H - PAD.b} stroke="#E4E8EE" />
          {rows.map((r, i) => {
            const total = r.principal + r.interest;
            const h = ((H - PAD.t - PAD.b) * total) / max;
            const hp = (h * r.principal) / (total || 1);
            const hi = h - hp;
            const x = PAD.l + i * bw + (bw - inner) / 2;
            const yTop = H - PAD.b - h;
            const on = hover === i;
            return (
              <g
                key={r.year}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                opacity={hover === null || on ? 1 : 0.45}
              >
                {/* generous hit target */}
                <rect x={PAD.l + i * bw} y={PAD.t} width={bw} height={H - PAD.t - PAD.b} fill="transparent" />
                <rect x={x} y={yTop} width={inner} height={Math.max(0, hi - 1)} fill={C_INTEREST} rx="3" />
                <rect x={x} y={yTop + hi + 1} width={inner} height={Math.max(0, hp - 1)} fill={C_PRINCIPAL} rx="3" />
              </g>
            );
          })}
          {rows.map((r, i) => (
            (rows.length <= 12 || i === 0 || i === rows.length - 1 || (i + 1) % 5 === 0) && (
              <text
                key={`lb-${r.year}`}
                x={PAD.l + i * bw + bw / 2}
                y={H - 8}
                fontSize="11"
                fill="#6B7787"
                textAnchor="middle"
              >
                {r.year}
              </text>
            )
          ))}
        </svg>

        {hover !== null && rows[hover] && (
          <div
            className="pointer-events-none absolute top-0 rounded-lg bg-ink px-3 py-2 text-white shadow-pop"
            style={{ left: `min(calc(${((hover + 0.5) / rows.length) * 100}% + 8px), calc(100% - 200px))` }}
          >
            <p className="text-[12px] font-bold">{t('mortgage.year')} {rows[hover].year}</p>
            <p className="mt-1 flex items-center gap-1.5 text-[12px]">
              <span className="h-2 w-2 rounded-sm" style={{ background: C_PRINCIPAL }} />
              {t('mortgage.principal')}: <b>{money(rows[hover].principal, { compact: true })}</b>
            </p>
            <p className="flex items-center gap-1.5 text-[12px]">
              <span className="h-2 w-2 rounded-sm" style={{ background: C_INTEREST }} />
              {t('mortgage.interest')}: <b>{money(rows[hover].interest, { compact: true })}</b>
            </p>
            <p className="mt-1 text-[11.5px] text-white/70">
              {t('mortgage.balance')}: {money(rows[hover].balance, { compact: true })}
            </p>
          </div>
        )}
      </div>
      <p className="sr-only">
        {rows.map((r) => `${lang === 'en' ? 'Year' : 'Год'} ${r.year}: ${Math.round(r.principal)} / ${Math.round(r.interest)}`).join('; ')}
      </p>
    </div>
  );
}

export default function MortgageCalc({ initialPrice = 12_000_000, compact = false, showSchedule = true }) {
  const { t, lang } = useI18n();
  const [price, setPrice] = useState(initialPrice);
  const [downPct, setDownPct] = useState(25);
  const [years, setYears] = useState(20);
  const [program, setProgram] = useState('base');
  const [rate, setRate] = useState(PROGRAMS[0].rate);

  const down = Math.round((price * downPct) / 100);
  const s = useMemo(() => summarise({ price, down, rateAnnual: rate, years }), [price, down, rate, years]);
  const rows = useMemo(() => (showSchedule ? schedule({ price, down, rateAnnual: rate, years }) : []), [price, down, rate, years, showSchedule]);

  const selectProgram = (id) => {
    setProgram(id);
    const p = PROGRAMS.find((x) => x.id === id);
    if (p) {
      setRate(p.rate);
      if (downPct < p.downMin) setDownPct(p.downMin);
    }
  };

  const maxPrice = 120_000_000;

  return (
    <div className={compact ? '' : 'grid gap-6 lg:grid-cols-[1.05fr_1fr]'}>
      <div className="space-y-5 rounded-2xl bg-white p-5 ring-1 ring-ink-line sm:p-6">
        <Slider
          label={t('mortgage.price')} value={price} onChange={setPrice}
          min={1_000_000} max={maxPrice} step={100_000} format={(v) => money(v, { compact: true })}
        />
        <Slider
          label={`${t('mortgage.down')} · ${downPct}%`} value={downPct} onChange={setDownPct}
          min={10} max={90} step={1} format={() => money(down, { compact: true })}
        />
        <Slider
          label={t('mortgage.term')} value={years} onChange={setYears}
          min={3} max={30} step={1} format={(v) => `${v} ${lang === 'en' ? 'yrs' : 'лет'}`}
        />
        <Slider
          label={t('mortgage.rate')} value={rate} onChange={setRate}
          min={3} max={30} step={0.1} format={(v) => `${v.toFixed(1).replace('.', ',')}%`}
        />

        <div>
          <p className="label">{t('mortgage.programs')}</p>
          <div className="flex flex-wrap gap-2">
            {PROGRAMS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectProgram(p.id)}
                className={`chip ${program === p.id ? 'chip-on' : ''}`}
                title={lang === 'en' ? p.noteEn : p.noteRu}
              >
                {lang === 'en' ? p.en : p.ru}
                <span className="font-bold">{p.rate.toFixed(1).replace('.', ',')}%</span>
              </button>
            ))}
          </div>
          <p className="mt-2.5 flex gap-2 text-[12px] leading-relaxed text-ink-mute">
            <IcInfo width={14} height={14} className="mt-0.5 shrink-0" />
            {t('mortgage.demoNote')}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl bg-ink p-6 text-white">
          <p className="text-[13px] uppercase tracking-wide text-white/60">{t('mortgage.monthly')}</p>
          <p className="mt-1 text-[38px] font-extrabold leading-none tracking-[-0.02em]">{money(s.monthly)}</p>
          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/15 pt-4 text-[13.5px]">
            <div>
              <p className="text-white/60">{t('mortgage.loan')}</p>
              <p className="mt-0.5 text-[16px] font-bold">{money(s.principal, { compact: true })}</p>
            </div>
            <div>
              <p className="text-white/60">{t('mortgage.overpay')}</p>
              <p className="mt-0.5 text-[16px] font-bold">{money(s.overpay, { compact: true })}</p>
            </div>
            <div>
              <p className="text-white/60">{t('mortgage.total')}</p>
              <p className="mt-0.5 text-[16px] font-bold">{money(s.total, { compact: true })}</p>
            </div>
            <div>
              <p className="text-white/60">{t('mortgage.income')}</p>
              <p className="mt-0.5 text-[16px] font-bold">{money(s.recommendedIncome, { compact: true })}</p>
            </div>
          </div>
        </div>

        {showSchedule && (
          <div className="rounded-2xl bg-white p-5 ring-1 ring-ink-line">
            <h3 className="mb-4 text-[16px] font-extrabold">{t('mortgage.schedule')}</h3>
            <ScheduleChart rows={rows} />
            <details className="mt-4">
              <summary className="cursor-pointer text-[13.5px] font-semibold text-brand-700">
                {lang === 'en' ? 'Show as table' : 'Показать таблицей'}
              </summary>
              <div className="mt-3 max-h-64 overflow-y-auto rounded-xl2 ring-1 ring-ink-line">
                <table className="w-full text-left text-[13px]">
                  <thead className="sticky top-0 bg-ink-bg text-[11.5px] uppercase text-ink-mute">
                    <tr>
                      <th className="px-3 py-2">{t('mortgage.year')}</th>
                      <th className="px-3 py-2 text-right">{t('mortgage.principal')}</th>
                      <th className="px-3 py-2 text-right">{t('mortgage.interest')}</th>
                      <th className="px-3 py-2 text-right">{t('mortgage.balance')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.year} className="border-t border-ink-line">
                        <td className="px-3 py-2">{r.year}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{num(r.principal)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{num(r.interest)}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-ink-mute">{num(r.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </div>
        )}
      </div>
    </div>
  );
}
