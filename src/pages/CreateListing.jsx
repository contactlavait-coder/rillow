import { createContext, useContext, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import photoLib from '../data/photos.json';
import {
  IcArrowLeft, IcArrowRight, IcCheck, IcClose, IcInfo, IcPlus, IcShield, IcWarn,
} from '../components/Icons';
import { useI18n } from '../i18n';
import { useAuth } from '../lib/auth';
import { useStore } from '../lib/store';
import {
  FEATURES, PROPERTY_TYPES, RENOVATIONS, cityById, comparables, districtsWithCounts, geo, specialists,
} from '../lib/filters';
import { area as fmtArea, money, num } from '../lib/format';
import { downscaleImage, dataUrlBytes } from '../lib/imageResize';

const WALLS = [
  { id: 'monolith', ru: 'Монолит', en: 'Monolithic' },
  { id: 'brick', ru: 'Кирпич', en: 'Brick' },
  { id: 'panel', ru: 'Панель', en: 'Panel' },
  { id: 'block', ru: 'Блочный', en: 'Block' },
  { id: 'wood', ru: 'Дерево', en: 'Timber' },
];
const STEPS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'];
const MAX_PHOTOS = 8;
const LIB = photoLib.photos || [];

const translitMap = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const translit = (s) => (s || '').toLowerCase().split('')
  .map((c) => (translitMap[c] !== undefined ? translitMap[c] : /[a-z0-9]/.test(c) ? c : '-'))
  .join('').replace(/-+/g, '-').replace(/^-|-$/g, '');
const titleCase = (s) => translit(s).split('-').filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

const blank = {
  dealType: 'sale',
  propertyType: 'apartment',
  cityId: 'msk',
  district: '',
  street: '',
  houseNo: '',
  metroName: '',
  metroMinutes: '',
  rooms: 2,
  area: '',
  livingArea: '',
  kitchenArea: '',
  floor: '',
  floors: '',
  ceiling: '2.7',
  buildYear: '2010',
  landArea: '',
  walls: 'panel',
  renovation: 'euro',
  features: [],
  description: '',
  photos: [],
  price: '',
  deposit: '',
  utilities: '',
  hoaFee: '',
  ownerType: 'owner',
  ownersCount: 1,
  ownedSince: 2018,
  encumbrance: '',
  registeredPeople: 0,
  alternativeDeal: false,
  cadastralNumber: '',
};

/**
 * Field must live at module scope.
 *
 * When it was declared inside CreateListing, every render produced a brand-new
 * component type, so React tore down and rebuilt the whole subtree on each
 * keystroke — the input lost focus after a single character. Hoisting it fixes
 * that; the two values it needs from the form (whether the user has attempted
 * submit, and the translated "required" string) come through a context so the
 * 27 call sites stay unchanged.
 */
const FieldCtx = createContext({ touched: false, requiredText: '' });

function Field({ id, label, children, error, hint }) {
  const { touched, requiredText } = useContext(FieldCtx);
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      {children}
      {hint && <p className="mt-1.5 text-[12.5px] text-ink-mute">{hint}</p>}
      {error && touched && <p className="mt-1.5 text-[12.5px] font-medium text-brand-700">{requiredText}</p>}
    </div>
  );
}

export default function CreateListing() {
  const { t, lang } = useI18n();
  const { status, user } = useAuth();
  const { addListing, notify } = useStore();
  const nav = useNavigate();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState(blank);
  const [touched, setTouched] = useState(false);
  const [done, setDone] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [termsOk, setTermsOk] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  /**
   * Must stay above every early return. `done` short-circuits the render after
   * publishing, and a hook below that point would run on some renders and not
   * others -- React error #310, which blanked the page after submission.
   */
  const fieldCtx = useMemo(() => ({ touched, requiredText: t('create.required') }), [touched, t]);

  const isHouse = form.propertyType === 'house' || form.propertyType === 'townhouse';
  const city = cityById.get(form.cityId);
  const districts = useMemo(() => districtsWithCounts(form.cityId), [form.cityId]);

  const set = (patch) => setForm((p) => ({ ...p, ...patch }));
  const toggleFeature = (id) => set({
    features: form.features.includes(id) ? form.features.filter((x) => x !== id) : [...form.features, id],
  });

  /* --------------------------------------------------------- validation */
  const errors = useMemo(() => {
    const e = {};
    if (step === 1) {
      if (!form.district) e.district = true;
      if (!form.street.trim()) e.street = true;
      if (!form.houseNo.trim()) e.houseNo = true;
    }
    if (step === 3) {
      if (!(Number(form.area) > 0)) e.area = true;
      if (!isHouse && !(Number(form.floors) > 0)) e.floors = true;
      if (!isHouse && !(Number(form.floor) > 0)) e.floor = true;
      if (!isHouse && Number(form.floor) > Number(form.floors)) e.floor = true;
    }
    if (step === 4 && form.photos.length === 0) e.photos = true;
    if (step === 5 && !(Number(form.price) > 0)) e.price = true;
    return e;
  }, [step, form, isHouse]);

  const canAdvance = Object.keys(errors).length === 0;

  const go = (dir) => {
    if (dir > 0) {
      setTouched(true);
      if (!canAdvance) return;
    }
    setTouched(false);
    setStep((s) => Math.max(0, Math.min(STEPS.length - 1, s + dir)));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /* ------------------------------------------------------------- photos */
  const addFiles = async (files) => {
    setUploading(true);
    const next = [...form.photos];
    for (const file of [...files].slice(0, MAX_PHOTOS - next.length)) {
      try {
        const url = await downscaleImage(file);
        next.push({ src: url, uploaded: true });
      } catch {
        notify(lang === 'en' ? 'Could not read that image' : 'Не удалось прочитать изображение');
      }
    }
    set({ photos: next });
    setUploading(false);
  };
  const addFromLibrary = (file) => {
    if (form.photos.length >= MAX_PHOTOS) return;
    const src = `/img/photos/${file}`;
    if (form.photos.some((p) => p.src === src)) return;
    set({ photos: [...form.photos, { src, uploaded: false }] });
  };
  const removePhoto = (i) => set({ photos: form.photos.filter((_, idx) => idx !== i) });
  const photoBytes = form.photos.reduce((s, p) => s + (p.uploaded ? dataUrlBytes(p.src) : 0), 0);

  /* ---------------------------------------------------------- estimate */
  const comps = useMemo(() => (Number(form.area) > 0
    ? comparables({ cityId: form.cityId, district: form.district, area: Number(form.area), rooms: Number(form.rooms) }, 3)
    : []), [form.cityId, form.district, form.area, form.rooms]);
  const suggested = comps.length
    ? Math.round(comps.reduce((s, l) => s + (l.perM2 || 0), 0) / comps.length) * Number(form.area || 0)
    : 0;

  /* ----------------------------------------------------------- publish */
  const publish = async () => {
    const areaN = Number(form.area);
    const priceN = Number(form.price);
    const typeMeta = PROPERTY_TYPES.find((x) => x.id === form.propertyType);
    const renMeta = RENOVATIONS.find((x) => x.id === form.renovation);
    const wallMeta = WALLS.find((x) => x.id === form.walls);
    const districtEn = (city?.districts || []).find((d) => d.ru === form.district)?.en || titleCase(form.district);
    const spec = specialists.find((s) => s.cityId === form.cityId) || specialists[0];
    const id = `RL-U${Date.now().toString(36).toUpperCase()}`;
    const today = new Date().toISOString().slice(0, 10);
    const jitter = (n) => (Math.random() - 0.5) * n;

    const l = {
      id,
      slug: `${translit(city?.ru || '')}-${translit(form.district)}-${form.propertyType}-${id.toLowerCase()}`,
      dealType: form.dealType,
      status: 'active',
      source: 'user',
      ownerUserId: user?.id || null,
      propertyType: form.propertyType,
      propertyTypeRu: typeMeta?.ru || '', propertyTypeEn: typeMeta?.en || '',
      complex: null,
      price: priceN,
      priceOld: null,
      perM2: form.dealType === 'sale' ? Math.round(priceN / Math.max(1, areaN)) : null,
      currency: 'RUB',
      deposit: form.dealType === 'rent' ? Number(form.deposit) || null : null,
      utilities: Number(form.utilities) || 0,
      hoaFee: Number(form.hoaFee) || 0,
      rooms: Number(form.rooms),
      area: areaN,
      livingArea: Number(form.livingArea) || +(areaN * 0.58).toFixed(1),
      kitchenArea: Number(form.kitchenArea) || +(areaN * 0.17).toFixed(1),
      landArea: isHouse ? Number(form.landArea) || null : null,
      floor: isHouse ? null : Number(form.floor),
      floors: Number(form.floors) || 1,
      ceiling: Number(form.ceiling) || 2.7,
      buildYear: Number(form.buildYear) || 2010,
      walls: form.walls, wallsRu: wallMeta?.ru || '', wallsEn: wallMeta?.en || '',
      renovation: form.renovation, renovationRu: renMeta?.ru || '', renovationEn: renMeta?.en || '',
      bathrooms: Number(form.rooms) >= 3 ? 2 : 1,
      bathType: 'separate',
      city: city?.ru || '', cityEn: city?.en || '', cityId: form.cityId,
      district: form.district, districtEn,
      street: form.street, houseNo: form.houseNo,
      address: `${city?.ru}, ${form.street}, ${form.houseNo}`,
      addressEn: `${city?.en}, ${titleCase(form.street)}, ${form.houseNo}`,
      metro: form.metroName
        ? {
          name: form.metroName,
          nameEn: titleCase(form.metroName),
          line: (city?.metro || []).find((m) => m.name === form.metroName)?.line || '',
          minutes: Number(form.metroMinutes) || 10,
          mode: (Number(form.metroMinutes) || 10) > 15 ? 'transport' : 'walk',
        }
        : null,
      // Approximate position: the demo has no geocoder, so we scatter around
      // the city centre and the listing page says the pin is approximate.
      lat: +((city?.lat || 55.75) + jitter(city?.spread || 0.08)).toFixed(5),
      lng: +((city?.lng || 37.61) + jitter((city?.spread || 0.08) * 1.6)).toFixed(5),
      photos: form.photos.map((p) => p.src),
      plan: '/img/plan-1.svg',
      features: form.features,
      specialistId: spec.id,
      listedDate: today,
      daysOnMarket: 0,
      views: 0,
      saves: 0,
      priceHistory: [{ date: today, price: priceN, from: null, event: 'listed' }],
      rillowEstimate: suggested || priceN,
      transparency: {
        docsVerified: false,
        ownerType: form.ownerType,
        ownersCount: Number(form.ownersCount) || 1,
        ownedSince: Number(form.ownedSince) || 2018,
        encumbrances: form.encumbrance || null,
        registeredPeople: Number(form.registeredPeople) || 0,
        alternativeDeal: !!form.alternativeDeal,
        cadastralNumber: form.cadastralNumber || '—',
        lastCheck: today,
        priceVsDistrict: 0,
        districtSample: 0,
        showingsLast30: 0,
        offersLast30: 0,
      },
      score: 55,
      title: '', titleEn: '',
      description: form.description || '',
      descriptionEn: form.description || '',
    };

    const areaRu = String(l.area).replace('.', ',');
    const selfNaming = l.propertyType === 'studio' || l.propertyType === 'room';
    l.title = selfNaming ? `${l.propertyTypeRu}, ${areaRu} м²`
      : `${l.rooms}-комн. ${l.propertyTypeRu.toLowerCase()}, ${areaRu} м²`;
    l.titleEn = selfNaming ? `${l.propertyTypeEn}, ${l.area} m²`
      : `${l.rooms}-room ${l.propertyTypeEn.toLowerCase()}, ${l.area} m²`;
    if (!l.description) {
      l.description = `${l.title} в районе ${l.district}, ${l.city}.`;
      l.descriptionEn = `${l.titleEn} in ${l.districtEn}, ${l.cityEn}.`;
    }

    if (!termsOk) {
      setTouched(true);
      notify(lang === 'en'
        ? 'Please accept the Rillow listing terms first.'
        : 'Сначала примите условия размещения Rillow.', 'warn');
      return;
    }
    setSaving(true);
    const res = await addListing(l);
    setSaving(false);
    if (!res?.ok) {
      notify(lang === 'en'
        ? 'Could not publish. Please try again.'
        : 'Не удалось опубликовать. Попробуйте ещё раз.', 'warn');
      return;
    }
    notify(res.status === 'pending'
      ? (lang === 'en' ? 'Sent for review' : 'Отправлено на проверку')
      : t('create.done'));
    setDone({ ...l, moderation: { status: res.status } });
    window.scrollTo({ top: 0 });
  };

  /* ------------------------------------------------------------ render */
  if (status === 'loading') {
    return <div className="container-r py-24"><div className="skel mx-auto h-8 w-56" /></div>;
  }
  if (status !== 'in') {
    return (
      <div className="container-r py-24 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          <IcShield width={26} height={26} />
        </span>
        <h1 className="mt-5 text-[26px] font-extrabold">{t('auth.gateTitle')}</h1>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-ink-mute">{t('auth.gateText')}</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to={`/login?next=${encodeURIComponent('/create')}`} className="btn-primary">{t('auth.signIn')}</Link>
          <Link to={`/signup?next=${encodeURIComponent('/create')}`} className="btn-ghost">{t('auth.signUp')}</Link>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="container-r py-20 text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-good/12 text-good">
          <IcCheck width={34} height={34} />
        </span>
        <h1 className="mt-6 text-[30px] font-extrabold tracking-[-0.03em]">{t('create.done')}</h1>
        <p className="mx-auto mt-3 max-w-lg text-[16px] text-ink-mute">{t('create.doneText')}</p>
        <div className="mx-auto mt-8 max-w-md overflow-hidden rounded-2xl bg-white text-left ring-1 ring-ink-line">
          <img src={done.photos[0]} alt="" className="h-44 w-full object-cover" />
          <div className="p-4">
            <p className="text-[20px] font-extrabold">{money(done.price)}</p>
            <p className="text-[14px] text-ink-soft">{done.title}</p>
            <p className="text-[12.5px] text-ink-mute">{done.address}</p>
          </div>
        </div>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to={`/listing/${done.slug}`} className="btn-primary">{t('create.viewListing')}</Link>
          <button type="button" className="btn-ghost" onClick={() => { setDone(null); setForm(blank); setStep(0); }}>
            {t('create.addAnother')}
          </button>
          <Link to="/account#listings" className="btn-ghost" onClick={() => nav('/account')}>{t('account.listings')}</Link>
        </div>
      </div>
    );
  }

  const err = (k) => (touched && errors[k] ? 'border-brand-600 ring-2 ring-brand-600/15' : '');

  return (
    <FieldCtx.Provider value={fieldCtx}>
    <div className="container-r py-10 pb-20">
      <h1 className="text-[28px] font-extrabold tracking-[-0.03em] sm:text-[36px]">{t('create.title')}</h1>
      <p className="mt-2 max-w-2xl text-[15px] text-ink-mute">{t('create.sub')}</p>

      {/* stepper */}
      <ol className="no-scrollbar mt-7 flex gap-2 overflow-x-auto pb-1">
        {STEPS.map((s, i) => (
          <li key={s} className="shrink-0">
            <button
              type="button"
              onClick={() => i < step && setStep(i)}
              disabled={i > step}
              className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-semibold transition ${
                i === step ? 'bg-brand-600 text-white'
                  : i < step ? 'bg-brand-50 text-brand-700 hover:bg-brand-100'
                    : 'bg-ink-bg text-ink-mute'}`}
            >
              <span className={`grid h-5 w-5 place-items-center rounded-full text-[11px] ${
                i < step ? 'bg-brand-600 text-white' : i === step ? 'bg-white/25' : 'bg-white'}`}
              >
                {i < step ? <IcCheck width={12} height={12} /> : i + 1}
              </span>
              {t(`create.${s}`)}
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="rounded-2xl bg-white p-5 ring-1 ring-ink-line sm:p-7">
          {/* ---------------------------------------------------- step 1 */}
          {step === 0 && (
            <div className="space-y-6">
              <div>
                <p className="label">{t('filter.dealType')}</p>
                <div className="grid grid-cols-2 gap-3">
                  {[['sale', t('create.dealSale')], ['rent', t('create.dealRent')]].map(([id, label]) => (
                    <button key={id} type="button" onClick={() => set({ dealType: id })}
                      className={`rounded-xl2 border px-4 py-4 text-[16px] font-bold transition ${
                        form.dealType === id ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-ink-line hover:border-ink-mute'}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="label">{t('create.type')}</p>
                <div className="flex flex-wrap gap-2">
                  {PROPERTY_TYPES.map((p) => (
                    <button key={p.id} type="button" onClick={() => set({ propertyType: p.id })}
                      className={`chip ${form.propertyType === p.id ? 'chip-on' : ''}`}>
                      {lang === 'en' ? p.en : p.ru}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------- step 2 */}
          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="cl-city" label={t('create.city')}>
                <select id="cl-city" className="field" value={form.cityId}
                  onChange={(e) => set({ cityId: e.target.value, district: '', metroName: '' })}>
                  {geo.map((c) => <option key={c.id} value={c.id}>{lang === 'en' ? c.en : c.ru}</option>)}
                </select>
              </Field>
              <Field id="cl-district" label={t('create.district')} error={errors.district}>
                <select id="cl-district" className={`field ${err('district')}`} value={form.district}
                  onChange={(e) => set({ district: e.target.value })}>
                  <option value="">—</option>
                  {districts.map(([d, n]) => <option key={d} value={d}>{d}{n ? ` (${n})` : ''}</option>)}
                </select>
              </Field>
              <Field id="cl-street" label={t('create.street')} error={errors.street}>
                <input id="cl-street" className={`field ${err('street')}`} value={form.street}
                  onChange={(e) => set({ street: e.target.value })} placeholder="ул. Ленина" />
              </Field>
              <Field id="cl-house" label={t('create.house')} error={errors.houseNo}>
                <input id="cl-house" className={`field ${err('houseNo')}`} value={form.houseNo}
                  onChange={(e) => set({ houseNo: e.target.value })} placeholder="12к3" />
              </Field>
              {city?.metro?.length > 0 && (
                <>
                  <Field id="cl-metro" label={`${t('create.metro')} (${t('common.optional')})`}>
                    <select id="cl-metro" className="field" value={form.metroName}
                      onChange={(e) => set({ metroName: e.target.value })}>
                      <option value="">—</option>
                      {city.metro.map((m) => <option key={m.name} value={m.name}>{m.name}</option>)}
                    </select>
                  </Field>
                  <Field id="cl-metromin" label={t('create.metroMin')}>
                    <input id="cl-metromin" type="number" min="1" max="60" className="field" value={form.metroMinutes}
                      onChange={(e) => set({ metroMinutes: e.target.value })} />
                  </Field>
                </>
              )}
            </div>
          )}

          {/* ---------------------------------------------------- step 3 */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <p className="label">{t('create.rooms')}</p>
                <div className="flex flex-wrap gap-2">
                  {[0, 1, 2, 3, 4, 5, 6].map((r) => (
                    <button key={r} type="button" onClick={() => set({ rooms: r })}
                      className={`chip ${Number(form.rooms) === r ? 'chip-on' : ''}`}>
                      {r === 0 ? t('filter.studio') : r}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="cl-walls" label={t('create.walls')}>
                  <select id="cl-walls" className="field" value={form.walls} onChange={(e) => set({ walls: e.target.value })}>
                    {WALLS.map((w) => <option key={w.id} value={w.id}>{lang === 'en' ? w.en : w.ru}</option>)}
                  </select>
                </Field>
                <Field id="cl-year" label={t('create.year')}>
                  <input id="cl-year" type="number" min="1900" max="2030" className="field" value={form.buildYear}
                    onChange={(e) => set({ buildYear: e.target.value })} />
                </Field>
              </div>
              <div>
                <p className="label">{t('create.renovation')}</p>
                <div className="flex flex-wrap gap-2">
                  {RENOVATIONS.map((rv) => (
                    <button key={rv.id} type="button" onClick={() => set({ renovation: rv.id })}
                      className={`chip ${form.renovation === rv.id ? 'chip-on' : ''}`}>
                      {lang === 'en' ? rv.en : rv.ru}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="label">{t('create.features')}</p>
                <div className="flex flex-wrap gap-2">
                  {FEATURES.map((ft) => (
                    <button key={ft.id} type="button" onClick={() => toggleFeature(ft.id)}
                      className={`chip ${form.features.includes(ft.id) ? 'chip-on' : ''}`}>
                      {form.features.includes(ft.id) && <IcCheck width={13} height={13} />}
                      {lang === 'en' ? ft.en : ft.ru}
                    </button>
                  ))}
                </div>
              </div>
              <Field id="cl-desc" label={t('create.description')}>
                <textarea id="cl-desc" rows={5} className="field resize-y" placeholder={t('create.descriptionPh')}
                  value={form.description} onChange={(e) => set({ description: e.target.value })} />
              </Field>
            </div>
          )}

          {/* ---------------------------------------------------- step 4 */}
          {step === 3 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="cl-area" label={t('create.area')} error={errors.area}>
                <input id="cl-area" type="number" min="5" step="0.1" className={`field ${err('area')}`} value={form.area}
                  onChange={(e) => set({ area: e.target.value })} />
              </Field>
              <Field id="cl-living" label={`${t('create.living')} (${t('common.optional')})`}>
                <input id="cl-living" type="number" min="0" step="0.1" className="field" value={form.livingArea}
                  onChange={(e) => set({ livingArea: e.target.value })} />
              </Field>
              <Field id="cl-kitchen" label={`${t('create.kitchen')} (${t('common.optional')})`}>
                <input id="cl-kitchen" type="number" min="0" step="0.1" className="field" value={form.kitchenArea}
                  onChange={(e) => set({ kitchenArea: e.target.value })} />
              </Field>
              <Field id="cl-ceiling" label={t('create.ceiling')}>
                <input id="cl-ceiling" type="number" min="2" max="6" step="0.05" className="field" value={form.ceiling}
                  onChange={(e) => set({ ceiling: e.target.value })} />
              </Field>
              {isHouse ? (
                <>
                  <Field id="cl-land" label={t('create.land')}>
                    <input id="cl-land" type="number" min="0" step="0.1" className="field" value={form.landArea}
                      onChange={(e) => set({ landArea: e.target.value })} />
                  </Field>
                  <Field id="cl-floors-h" label={t('create.floors')}>
                    <input id="cl-floors-h" type="number" min="1" max="5" className="field" value={form.floors}
                      onChange={(e) => set({ floors: e.target.value })} />
                  </Field>
                </>
              ) : (
                <>
                  <Field id="cl-floor" label={t('create.floor')} error={errors.floor}>
                    <input id="cl-floor" type="number" min="1" max="100" className={`field ${err('floor')}`} value={form.floor}
                      onChange={(e) => set({ floor: e.target.value })} />
                  </Field>
                  <Field id="cl-floors" label={t('create.floors')} error={errors.floors}>
                    <input id="cl-floors" type="number" min="1" max="100" className={`field ${err('floors')}`} value={form.floors}
                      onChange={(e) => set({ floors: e.target.value })} />
                  </Field>
                </>
              )}
            </div>
          )}

          {/* ---------------------------------------------------- step 5 */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="label mb-0">{t('create.photos')}</p>
                  <span className="text-[12.5px] text-ink-mute">{form.photos.length}/{MAX_PHOTOS}</span>
                </div>
                <input
                  ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden
                  onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading || form.photos.length >= MAX_PHOTOS}
                  className={`mt-2 flex w-full flex-col items-center justify-center gap-2 rounded-xl2 border-2 border-dashed px-6 py-10 transition ${
                    touched && errors.photos ? 'border-brand-600 bg-brand-50' : 'border-ink-line hover:border-brand-500 hover:bg-brand-50/40'}`}
                >
                  <IcPlus width={24} height={24} className="text-brand-600" />
                  <span className="text-[15px] font-semibold">{uploading ? t('common.loading') : t('create.upload')}</span>
                  <span className="text-[12.5px] text-ink-mute">{t('create.uploadHint')}</span>
                </button>
                {touched && errors.photos && (
                  <p className="mt-2 text-[12.5px] font-medium text-brand-700">{t('create.required')}</p>
                )}
                {photoBytes > 2_500_000 && (
                  <p className="mt-2 flex gap-2 text-[12.5px] text-warn">
                    <IcWarn width={15} height={15} className="mt-0.5 shrink-0" />
                    {lang === 'en'
                      ? 'These photos are large for browser storage — consider fewer or smaller files.'
                      : 'Фотографии занимают много места в браузере — уменьшите количество или размер.'}
                  </p>
                )}
              </div>

              {form.photos.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {form.photos.map((p, i) => (
                    <div key={p.src.slice(0, 40) + i} className="group relative overflow-hidden rounded-xl2 ring-1 ring-ink-line">
                      <img src={p.src} alt="" className="h-28 w-full object-cover" />
                      {i === 0 && (
                        <span className="absolute left-2 top-2 badge bg-brand-600 text-white">{t('create.cover')}</span>
                      )}
                      <button
                        type="button"
                        onClick={() => removePhoto(i)}
                        aria-label={t('create.remove')}
                        className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-ink hover:bg-white"
                      >
                        <IcClose width={14} height={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {LIB.length > 0 && (
                <div>
                  <p className="label">{t('create.orPick')}</p>
                  <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto rounded-xl2 bg-ink-bg p-2 sm:grid-cols-6">
                    {LIB.slice(0, 60).map((ph) => (
                      <button
                        key={ph.file}
                        type="button"
                        onClick={() => addFromLibrary(ph.file)}
                        className="overflow-hidden rounded-lg ring-1 ring-ink-line transition hover:ring-2 hover:ring-brand-500"
                        title={ph.title}
                      >
                        <img src={`/img/photos/${ph.file}`} alt="" loading="lazy" className="h-16 w-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ---------------------------------------------------- step 6 */}
          {step === 5 && (
            <div className="space-y-5">
              <Field
                id="cl-price"
                label={form.dealType === 'rent' ? t('create.priceMonth') : t('create.price')}
                error={errors.price}
              >
                <input id="cl-price" type="number" min="0" step="1000" className={`field text-[18px] font-bold ${err('price')}`}
                  value={form.price} onChange={(e) => set({ price: e.target.value })} />
              </Field>

              {suggested > 0 && form.dealType === 'sale' && (
                <div className="rounded-xl2 bg-brand-50 px-4 py-3">
                  <p className="text-[13px] font-bold text-brand-800">{t('create.suggested')}</p>
                  <p className="mt-1 text-[20px] font-extrabold text-brand-900">
                    {money(Math.round(suggested * 0.93), { compact: true })} — {money(Math.round(suggested * 1.07), { compact: true })}
                  </p>
                  <button type="button" className="mt-2 text-[13px] font-semibold text-brand-700 underline"
                    onClick={() => set({ price: String(Math.round(suggested / 100000) * 100000) })}>
                    {lang === 'en' ? 'Use the mid estimate' : 'Подставить среднюю оценку'}
                  </button>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                {form.dealType === 'rent' && (
                  <Field id="cl-dep" label={t('create.deposit')}>
                    <input id="cl-dep" type="number" min="0" step="1000" className="field" value={form.deposit}
                      onChange={(e) => set({ deposit: e.target.value })} />
                  </Field>
                )}
                <Field id="cl-util" label={t('create.utilities')}>
                  <input id="cl-util" type="number" min="0" step="100" className="field" value={form.utilities}
                    onChange={(e) => set({ utilities: e.target.value })} />
                </Field>
                <Field id="cl-hoa" label={t('create.hoa')}>
                  <input id="cl-hoa" type="number" min="0" step="100" className="field" value={form.hoaFee}
                    onChange={(e) => set({ hoaFee: e.target.value })} />
                </Field>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------- step 7 */}
          {step === 6 && (
            <div className="space-y-5">
              <p className="flex gap-2 rounded-xl2 bg-brand-50 px-4 py-3 text-[13px] leading-relaxed text-brand-800">
                <IcInfo width={16} height={16} className="mt-0.5 shrink-0" />
                {t('create.docsIntro')}
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="cl-owner" label={t('create.ownerType')}>
                  <select id="cl-owner" className="field" value={form.ownerType} onChange={(e) => set({ ownerType: e.target.value })}>
                    <option value="owner">{t('create.owner')}</option>
                    <option value="developer">{t('create.developer')}</option>
                    <option value="agency">{t('create.agency')}</option>
                  </select>
                </Field>
                <Field id="cl-owners" label={t('create.ownersCount')}>
                  <input id="cl-owners" type="number" min="1" max="10" className="field" value={form.ownersCount}
                    onChange={(e) => set({ ownersCount: e.target.value })} />
                </Field>
                <Field id="cl-since" label={t('create.ownedSince')}>
                  <input id="cl-since" type="number" min="1950" max="2026" className="field" value={form.ownedSince}
                    onChange={(e) => set({ ownedSince: e.target.value })} />
                </Field>
                <Field id="cl-enc" label={t('create.encumbrance')}>
                  <select id="cl-enc" className="field" value={form.encumbrance} onChange={(e) => set({ encumbrance: e.target.value })}>
                    <option value="">{t('create.encNone')}</option>
                    <option value="mortgage">{t('create.encMortgage')}</option>
                    <option value="minor_share">{t('create.encShare')}</option>
                  </select>
                </Field>
                <Field id="cl-reg" label={t('create.registered')}>
                  <input id="cl-reg" type="number" min="0" max="20" className="field" value={form.registeredPeople}
                    onChange={(e) => set({ registeredPeople: e.target.value })} />
                </Field>
                <Field id="cl-cad" label={`${t('create.cadastral')} (${t('common.optional')})`}>
                  <input id="cl-cad" className="field" placeholder={t('create.cadastralPh')} value={form.cadastralNumber}
                    onChange={(e) => set({ cadastralNumber: e.target.value })} />
                </Field>
              </div>
              <label className="flex cursor-pointer items-center gap-3 text-[15px] text-ink-soft">
                <input type="checkbox" checked={form.alternativeDeal}
                  onChange={() => set({ alternativeDeal: !form.alternativeDeal })}
                  className="h-[18px] w-[18px] rounded border-ink-line text-brand-600 focus:ring-brand-600" />
                {t('create.altDeal')}
              </label>
            </div>
          )}

          {/* ---------------------------------------------------- step 8 */}
          {step === 7 && (
            <div className="space-y-5">
              <p className="flex gap-2 rounded-xl2 bg-ink-bg px-4 py-3 text-[13px] leading-relaxed text-ink-mute">
                <IcInfo width={16} height={16} className="mt-0.5 shrink-0" />
                {t('create.reviewIntro')}
              </p>
              <dl className="grid gap-x-8 sm:grid-cols-2">
                {[
                  [t('filter.dealType'), form.dealType === 'rent' ? t('create.dealRent') : t('create.dealSale')],
                  [t('create.type'), PROPERTY_TYPES.find((x) => x.id === form.propertyType)?.[lang === 'en' ? 'en' : 'ru']],
                  [t('filter.city'), lang === 'en' ? city?.en : city?.ru],
                  [t('create.district'), form.district],
                  [t('create.street'), `${form.street}, ${form.houseNo}`],
                  [t('create.rooms'), Number(form.rooms) === 0 ? t('filter.studio') : form.rooms],
                  [t('facts.area'), form.area ? fmtArea(Number(form.area), lang) : '—'],
                  [t('facts.floor'), isHouse ? form.floors : `${form.floor}/${form.floors}`],
                  [t('create.year'), form.buildYear],
                  [t('create.renovation'), RENOVATIONS.find((x) => x.id === form.renovation)?.[lang === 'en' ? 'en' : 'ru']],
                  [form.dealType === 'rent' ? t('create.priceMonth') : t('create.price'), form.price ? money(Number(form.price)) : '—'],
                  [t('create.photos'), num(form.photos.length)],
                  [t('create.ownerType'), t(`create.${form.ownerType}`)],
                  [t('create.encumbrance'), form.encumbrance ? t(form.encumbrance === 'mortgage' ? 'create.encMortgage' : 'create.encShare') : t('create.encNone')],
                ].map(([k, v]) => (
                  <div key={k} className="border-b border-ink-line py-2.5">
                    <dt className="text-[13px] text-ink-mute">{k}</dt>
                    <dd className="mt-0.5 text-[14.5px] font-semibold">{v || '—'}</dd>
                  </div>
                ))}
              </dl>
              {form.photos.length > 0 && (
                <div className="grid grid-cols-4 gap-2">
                  {form.photos.slice(0, 4).map((p, i) => (
                    <img key={i} src={p.src} alt="" className="h-20 w-full rounded-lg object-cover" />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Terms gate. The database refuses an insert without an acceptance
              timestamp, so this is enforced server-side too, not just here. */}
          {step === STEPS.length - 1 && (
            <div className="mt-8 rounded-xl2 border border-ink-line bg-ink-bg/50 p-4">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={termsOk}
                  onChange={(e) => setTermsOk(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
                />
                <span className="text-[14px] leading-snug">
                  {lang === 'en'
                    ? 'I confirm this listing is accurate, that I am entitled to advertise this property, and I accept the Rillow listing terms.'
                    : 'Подтверждаю, что объявление достоверно, что я вправе размещать этот объект, и принимаю условия размещения Rillow.'}
                </span>
              </label>
              <p className="mt-2.5 pl-7 text-[12.5px] text-ink-mute">
                {lang === 'en'
                  ? 'Listings are checked by Rillow before they appear publicly. This usually takes a few hours.'
                  : 'Объявления проверяются Rillow перед публикацией. Обычно это занимает несколько часов.'}
              </p>
            </div>
          )}

          {/* nav */}
          <div className="mt-8 flex items-center gap-3 border-t border-ink-line pt-6">
            <button type="button" onClick={() => go(-1)} disabled={step === 0} className="btn-ghost">
              <IcArrowLeft width={16} height={16} />{t('create.back')}
            </button>
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={() => go(1)} className="btn-primary ml-auto">
                {t('create.next')}<IcArrowRight width={16} height={16} />
              </button>
            ) : (
              <button
                type="button"
                onClick={publish}
                disabled={saving || !termsOk}
                className="btn-primary ml-auto disabled:cursor-not-allowed disabled:opacity-50"
              >
                <IcCheck width={17} height={17} />
                {saving
                  ? (lang === 'en' ? 'Publishing…' : 'Публикуем…')
                  : t('create.publish')}
              </button>
            )}
          </div>
        </div>

        {/* live preview */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-2 px-1 text-[12px] font-bold uppercase tracking-wider text-ink-mute">
            {lang === 'en' ? 'Preview' : 'Предпросмотр'}
          </p>
          <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-ink-line">
            <div className="aspect-[4/3] bg-ink-bg">
              {form.photos[0]
                ? <img src={form.photos[0].src} alt="" className="h-full w-full object-cover" />
                : <div className="grid h-full place-items-center text-[13px] text-ink-mute">{t('create.photos')}</div>}
            </div>
            <div className="p-4">
              <p className="text-[20px] font-extrabold">
                {form.price ? money(Number(form.price)) : '—'}
                {form.dealType === 'rent' && form.price && <span className="text-[12px] font-medium text-ink-mute">{t('card.perMonth')}</span>}
              </p>
              <p className="mt-1 truncate text-[14px] font-semibold">
                {Number(form.rooms) === 0 ? t('filter.studio') : `${form.rooms} ${t('filter.rooms').toLowerCase()}`}
                {form.area ? ` · ${fmtArea(Number(form.area), lang)}` : ''}
              </p>
              <p className="mt-1 truncate text-[13px] text-ink-mute">
                {[lang === 'en' ? city?.en : city?.ru, form.district, form.street].filter(Boolean).join(', ') || '—'}
              </p>
            </div>
          </div>
          <p className="mt-3 px-1 text-[12px] leading-relaxed text-ink-mute">
            {lang === 'en'
              ? 'Your listing joins search results immediately. Rillow’s legal check runs afterwards and updates the transparency block.'
              : 'Объявление попадёт в поиск сразу. Юридическая проверка Rillow идёт следом и обновит блок прозрачности.'}
          </p>
        </aside>
      </div>
    </div>
    </FieldCtx.Provider>
  );
}
