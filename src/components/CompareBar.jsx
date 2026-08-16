import { Link, useLocation } from 'react-router-dom';
import { IcClose, IcCompare } from './Icons';
import { useI18n } from '../i18n';
import { useStore } from '../lib/store';
import { byId } from '../lib/filters';
import { money } from '../lib/format';

/** Sticky tray that appears once anything is in the compare set. */
export default function CompareBar() {
  const { t } = useI18n();
  const { compare, toggleCompare, clearCompare, maxCompare } = useStore();
  const loc = useLocation();

  if (!compare.length || loc.pathname === '/compare') return null;
  const items = compare.map((id) => byId.get(id)).filter(Boolean);

  return (
    <div className="no-print fixed inset-x-0 bottom-0 z-[900] border-t border-ink-line bg-white/97 backdrop-blur-md">
      <div className="container-r flex items-center gap-3 py-3">
        <span className="hidden shrink-0 items-center gap-2 text-[13px] font-bold text-ink-soft sm:inline-flex">
          <IcCompare width={16} height={16} />
          {t('compare.title')}
          <span className="text-ink-mute">{items.length}/{maxCompare}</span>
        </span>

        <div className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto">
          {items.map((l) => (
            <div key={l.id} className="relative flex shrink-0 items-center gap-2 rounded-xl2 bg-ink-bg py-1.5 pl-1.5 pr-7">
              <img src={l.photos[0]} alt="" className="h-9 w-12 rounded-md object-cover" />
              <span className="text-[13px] font-semibold">{money(l.price, { compact: true })}</span>
              <button
                type="button"
                onClick={() => toggleCompare(l.id)}
                className="absolute right-1 top-1/2 -translate-y-1/2 rounded p-1 text-ink-mute hover:bg-white hover:text-ink"
                aria-label={t('saved.remove')}
              >
                <IcClose width={14} height={14} />
              </button>
            </div>
          ))}
        </div>

        <button type="button" onClick={clearCompare} className="btn-ghost btn-sm shrink-0">{t('compare.clear')}</button>
        <Link to="/compare" className="btn-primary btn-sm shrink-0">{t('cta.compare')}</Link>
      </div>
    </div>
  );
}
