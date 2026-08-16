import { Link } from 'react-router-dom';
import { useI18n } from '../i18n';
import { IcCheck, IcClock, IcStar } from './Icons';
import { num } from '../lib/format';

const LANG_LABEL = { ru: 'RU', en: 'EN', tt: 'TT', zh: 'ZH', de: 'DE' };

export default function SpecialistCard({ s, onBook, compact = false, showCity = true }) {
  const { t, lang, f } = useI18n();

  return (
    <div className={`rounded-2xl bg-white ring-1 ring-ink-line ${compact ? 'p-4' : 'p-5'}`}>
      <div className="flex items-start gap-4">
        <img
          src={s.photo}
          alt={s.name}
          loading="lazy"
          className={`shrink-0 rounded-full bg-ink-bg object-cover ${compact ? 'h-14 w-14' : 'h-16 w-16'}`}
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-bold text-ink">{f(s, 'name')}</p>
          <p className="mt-0.5 text-[13px] text-ink-mute">
            {t('spec.role')}{showCity && ` · ${f(s, 'city')}`}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
            <span className="inline-flex items-center gap-1 font-semibold text-ink">
              <IcStar filled width={14} height={14} className="text-brand-600" />
              {s.rating.toFixed(2).replace('.', ',')}
              <span className="font-normal text-ink-mute">({s.reviews})</span>
            </span>
            <span className="text-ink-mute">{num(s.showings)} {t('spec.showings')}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-xl2 bg-brand-50 px-3 py-2.5">
        <IcCheck width={16} height={16} className="mt-0.5 shrink-0 text-brand-700" />
        <div>
          <p className="text-[13px] font-bold text-brand-800">{t('spec.salary')}</p>
          <p className="mt-0.5 text-[12.5px] leading-snug text-brand-800/80">{t('spec.salaryNote')}</p>
        </div>
      </div>

      {!compact && (
        <>
          <p className="mt-4 text-[13.5px] leading-relaxed text-ink-soft">{f(s, 'bio')}</p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-[13px]">
            <div>
              <p className="text-[12px] uppercase tracking-wide text-ink-mute">{t('spec.specialties')}</p>
              <p className="mt-1 font-medium text-ink-soft">
                {(lang === 'en' ? s.specialtiesEn : s.specialties).join(' · ')}
              </p>
            </div>
            <div>
              <p className="text-[12px] uppercase tracking-wide text-ink-mute">{t('spec.languages')}</p>
              <p className="mt-1 font-medium text-ink-soft">{s.languages.map((l) => LANG_LABEL[l] || l).join(' · ')}</p>
            </div>
          </div>
        </>
      )}

      <div className="mt-4 flex items-center gap-3">
        <button type="button" onClick={onBook} className="btn-primary flex-1">{t('cta.book')}</button>
        {!compact && (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12.5px] text-ink-mute">
            <IcClock width={14} height={14} />
            {t('spec.responds')} ~{s.responseMin} {t('book.min')}
          </span>
        )}
      </div>

      {compact && (
        <p className="mt-2.5 inline-flex items-center gap-1.5 text-[12.5px] text-ink-mute">
          <IcClock width={14} height={14} />
          {t('spec.responds')} ~{s.responseMin} {t('book.min')}
          <Link to="/specialists" className="link ml-auto">{t('cta.more')}</Link>
        </p>
      )}
    </div>
  );
}
