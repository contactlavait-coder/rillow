import { useStore } from '../lib/store';
import { IcCheck } from './Icons';

export default function Toast() {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-24 left-1/2 z-[2500] -translate-x-1/2 animate-pop-in"
    >
      <div className="flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[14px] font-semibold text-white shadow-pop">
        <IcCheck width={16} height={16} className="text-brand-300" />
        {toast.message}
      </div>
    </div>
  );
}
