import { Link } from 'react-router-dom';
import { LogoMark } from '../components/Logo';
import { useI18n } from '../i18n';

export default function NotFound() {
  const { t, lang } = useI18n();
  return (
    <div className="container-r grid place-items-center py-28 text-center">
      <LogoMark size={52} />
      <h1 className="mt-6 text-[48px] font-extrabold leading-none tracking-[-0.04em]">404</h1>
      <p className="mt-3 max-w-md text-[16px] text-ink-mute">
        {lang === 'en'
          ? 'This page does not exist. The listing may have been sold, rented or withdrawn.'
          : 'Такой страницы нет. Возможно, объект продан, сдан или снят с публикации.'}
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-primary">Rillow</Link>
        <Link to="/search" className="btn-ghost">{t('search.button')}</Link>
      </div>
    </div>
  );
}
