import { useEffect, useMemo, useState } from 'react';
import { IcCheck, IcClose } from './Icons';
import { useI18n } from '../i18n';
import { DEFAULT_FILTERS, FEATURES, PROPERTY_TYPES, RENOVATIONS, districtsWithCounts, geo } from '../lib/filters';
import { money } from '../lib/format';

const ROOM_OPTS = [0, 1, 2, 3, 4, 5];
const PRICE_STEPS_SALE = [2e6, 5e6, 8e6, 12e6, 18e6, 25e6, 40e6, 60e6, 100e6];
const PRICE_STEPS_RENT = [20e3, 35e3, 50e3, 75e3, 100e3, 150e3, 250e3, 400e3];

function Section({ title, children, className = '' }) {
  return (
    <div className={`border-b border-ink-line py-5 last:border-0 ${className}`}>
      <h3 className="mb-3 text-[13px] font-bold uppercase tracking-wider text-ink-mute">{title}</h3>
      {children}
    </div>
  );
}

function Toggle({ on, onClick, children }) {
  return (
    <button type="button" onClick={onClick} className={`chip ${on ? 'chip-on' : ''}`} aria-pressed={on}>
      {on && <IcCheck width={13} height={13} />}
      {children}
    </button>
  );
}

function MoneySelect({ value, onChange, steps, placeholder }) {
  return (
    <select className="field" value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder}</option>
      {steps.map((s) => (
        <option key={s} value={s}>{money(s, { compact: true })}</option>
      ))}
    </select>
  );
}

export default function FilterPanel({ filters, onChange, onReset, onClose, resultCount }) {
  const { t, lang } = useI18n();
  const [local, setLocal] = useState(filters);

  useEffect(() => setLocal(filters), [filters]);

  const set = (patch) => setLocal((p) => ({ ...p, ...patch, page: 1 }));
  const toggleIn = (key, val) => set({
    [key]: local[key].includes(val) ? local[key].filter((x) => x !== val) : [...local[key], val],
  });

  const districts = useMemo(
    () => (local.city ? districtsWithCounts(local.city, local.deal) : []),
    [local.city, local.deal],
  );

  const steps = local.deal === 'rent' ? PRICE_STEPS_RENT : PRICE_STEPS_SALE;

  const apply = () => { onChange(local); onClose?.(); };
  const reset = () => { setLocal({ ...DEFAULT_FILTERS, deal: local.deal }); onReset({ ...DEFAULT_FILTERS, deal: local.deal }); };

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-ink-line px-5 py-4">
        <h2 className="text-[19px] font-extrabold">{t('search.filters')}</h2>
        {onClose && (
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-ink-bg" aria-label={t('nav.close')}>
            <IcClose />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-5">
        <Section title={t('filter.dealType')}>
          <div className="grid grid-cols-2 gap-2">
            {['sale', 'rent'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => set({ deal: d, priceMin: '', priceMax: '' })}
                className={`rounded-xl2 border px-3 py-2.5 text-[15px] font-semibold transition ${
                  local.deal === d ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-ink-line text-ink-soft hover:border-ink-mute'}`}
              >
                {t(d === 'sale' ? 'filter.sale' : 'filter.rent')}
              </button>
            ))}
          </div>
        </Section>

        <Section title={t('filter.city')}>
          <select className="field" value={local.city} onChange={(e) => set({ city: e.target.value, districts: [] })}>
            <option value="">{t('common.all')}</option>
            {geo.map((c) => <option key={c.id} value={c.id}>{lang === 'en' ? c.en : c.ru}</option>)}
          </select>
          {districts.length > 0 && (
            <div className="mt-3 flex max-h-44 flex-wrap gap-2 overflow-y-auto">
              {districts.map(([d, n]) => (
                <Toggle key={d} on={local.districts.includes(d)} onClick={() => toggleIn('districts', d)}>
                  {d} <span className="text-ink-mute">{n}</span>
                </Toggle>
              ))}
            </div>
          )}
        </Section>

        <Section title={t('filter.price')}>
          <div className="grid grid-cols-2 gap-2">
            <MoneySelect value={local.priceMin} onChange={(v) => set({ priceMin: v })} steps={steps} placeholder={t('filter.priceFrom')} />
            <MoneySelect value={local.priceMax} onChange={(v) => set({ priceMax: v })} steps={steps} placeholder={t('filter.priceTo')} />
          </div>
        </Section>

        <Section title={t('filter.rooms')}>
          <div className="flex flex-wrap gap-2">
            {ROOM_OPTS.map((r) => (
              <Toggle key={r} on={local.rooms.includes(r)} onClick={() => toggleIn('rooms', r)}>
                {r === 0 ? t('filter.studio') : r === 5 ? '5+' : r}
              </Toggle>
            ))}
          </div>
        </Section>

        <Section title={t('filter.type')}>
          <div className="flex flex-wrap gap-2">
            {PROPERTY_TYPES.map((p) => (
              <Toggle key={p.id} on={local.types.includes(p.id)} onClick={() => toggleIn('types', p.id)}>
                {lang === 'en' ? p.en : p.ru}
              </Toggle>
            ))}
          </div>
        </Section>

        <Section title={t('filter.area')}>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" min="0" className="field" placeholder={t('filter.priceFrom')}
              value={local.areaMin} onChange={(e) => set({ areaMin: e.target.value })} />
            <input type="number" min="0" className="field" placeholder={t('filter.priceTo')}
              value={local.areaMax} onChange={(e) => set({ areaMax: e.target.value })} />
          </div>
        </Section>

        <Section title={t('filter.floor')}>
          <div className="flex flex-wrap gap-2">
            <Toggle on={local.notFirstFloor} onClick={() => set({ notFirstFloor: !local.notFirstFloor })}>{t('filter.floorNotFirst')}</Toggle>
            <Toggle on={local.notLastFloor} onClick={() => set({ notLastFloor: !local.notLastFloor })}>{t('filter.floorNotLast')}</Toggle>
          </div>
        </Section>

        <Section title={t('filter.metro')}>
          <div className="flex flex-wrap gap-2">
            {['', '5', '10', '15', '20'].map((m) => (
              <Toggle key={m || 'any'} on={String(local.metroMax) === m} onClick={() => set({ metroMax: m })}>
                {m ? `≤ ${m} ${t('common.min')}` : t('filter.any')}
              </Toggle>
            ))}
          </div>
        </Section>

        <Section title={t('filter.buildYear')}>
          <div className="flex flex-wrap gap-2">
            {['', '1970', '2000', '2015', '2023'].map((y) => (
              <Toggle key={y || 'any'} on={String(local.yearMin) === y} onClick={() => set({ yearMin: y })}>
                {y ? `${t('common.from')} ${y}` : t('filter.any')}
              </Toggle>
            ))}
          </div>
        </Section>

        <Section title={t('filter.renovation')}>
          <div className="flex flex-wrap gap-2">
            {RENOVATIONS.map((rv) => (
              <Toggle key={rv.id} on={local.renovations.includes(rv.id)} onClick={() => toggleIn('renovations', rv.id)}>
                {lang === 'en' ? rv.en : rv.ru}
              </Toggle>
            ))}
          </div>
        </Section>

        <Section title={t('filter.features')}>
          <div className="flex flex-wrap gap-2">
            {FEATURES.map((ft) => (
              <Toggle key={ft.id} on={local.features.includes(ft.id)} onClick={() => toggleIn('features', ft.id)}>
                {lang === 'en' ? ft.en : ft.ru}
              </Toggle>
            ))}
          </div>
        </Section>

        <Section title="Rillow">
          <div className="space-y-2.5">
            {[
              ['verifiedOnly', t('filter.verifiedOnly')],
              ['noEncumbrance', t('filter.noEncumbrance')],
              ['belowMarket', t('filter.belowMarket')],
            ].map(([key, label]) => (
              <label key={key} className="flex cursor-pointer items-center gap-3 text-[15px] text-ink-soft">
                <input
                  type="checkbox"
                  checked={local[key]}
                  onChange={() => set({ [key]: !local[key] })}
                  className="h-[18px] w-[18px] rounded border-ink-line text-brand-600 focus:ring-brand-600"
                />
                {label}
              </label>
            ))}
          </div>
        </Section>
      </div>

      <div className="flex items-center gap-3 border-t border-ink-line bg-white px-5 py-4">
        <button type="button" onClick={reset} className="btn-ghost flex-1">{t('cta.reset')}</button>
        <button type="button" onClick={apply} className="btn-primary flex-[2]">
          {t('cta.apply')}{resultCount !== undefined && ` · ${resultCount}`}
        </button>
      </div>
    </div>
  );
}
