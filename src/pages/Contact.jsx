import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { IcCheck, IcClock, IcInfo, IcMail, IcPhone, IcPin, IcWarn } from '../components/Icons';
import { useI18n } from '../i18n';
import { useAuth } from '../lib/auth';
import { useStore } from '../lib/store';
import { listingsAreRemote, sendContactMessage } from '../lib/listings/remote';
import { geo, specialists } from '../lib/filters';

const DEPTS = ['general', 'buying', 'selling', 'renting', 'mortgage', 'legal', 'press', 'complaint'];

export default function Contact() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const { addMessage, notify } = useStore();
  const [form, setForm] = useState({
    dept: 'general',
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    message: '',
  });
  const [sent, setSent] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  // One office per city that has specialists — the same roster the site uses.
  const offices = useMemo(() => {
    const ids = [...new Set(specialists.map((s) => s.cityId))];
    return geo.filter((c) => ids.includes(c.id)).slice(0, 12);
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    // Keep the local copy either way, so the visitor's own history survives,
    // but the message must actually reach Rillow when a backend is configured.
    addMessage(form);
    if (listingsAreRemote()) {
      try {
        await sendContactMessage({ ...form, topic: form.dept });
      } catch {
        notify(lang === 'en'
          ? 'Could not send just now — please email us directly.'
          : 'Не удалось отправить — напишите нам на почту.', 'warn');
        return;
      }
    }
    notify(t('contact.sent'));
    setSent(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const faq = lang === 'en'
    ? [
      ['Do you charge tenants anything?', 'No. Viewings are run by salaried employees, so there is no commission to pass on. If anyone asks you for a viewing fee in our name, tell us.'],
      ['How is a Rillow specialist paid?', 'A fixed monthly salary plus a quality bonus based on response time, client ratings and how complete the property record is. The deal price is not part of it.'],
      ['Can I list a home myself?', 'Yes — create an account and use “Post a listing”. Our legal team runs the document check afterwards and the result publishes in the transparency block.'],
      ['What does the seller pay?', 'A fixed package price, quoted before any work starts, instead of a percentage of the sale.'],
    ]
    : [
      ['Берёте ли вы деньги с арендатора?', 'Нет. Показ проводит штатный сотрудник, комиссию перекладывать не на кого. Если кто-то от нашего имени просит плату за показ — сообщите нам.'],
      ['Как платят специалисту Rillow?', 'Фиксированный оклад плюс премия за качество: скорость ответа, оценки клиентов, полнота данных об объекте. Цены сделки в формуле нет.'],
      ['Можно ли разместить объект самому?', 'Да — создайте аккаунт и нажмите «Разместить объявление». Юристы проверят документы, результат появится в блоке прозрачности.'],
      ['Сколько платит продавец?', 'Фиксированная стоимость пакета, названная до начала работы, вместо процента от сделки.'],
    ];

  return (
    <div className="pb-16">
      <section className="border-b border-ink-line bg-ink-bg/60">
        <div className="container-r py-12 sm:py-16">
          <h1 className="text-[32px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[44px]">{t('contact.title')}</h1>
          <p className="mt-3 max-w-2xl text-[16px] text-ink-mute sm:text-[18px]">{t('contact.sub')}</p>
          <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-[14.5px]">
            <span className="inline-flex items-center gap-2 text-ink-soft">
              <IcPhone width={17} height={17} className="text-brand-600" />
              <a className="link" href="tel:+78001234567">8 800 123-45-67</a>
            </span>
            <span className="inline-flex items-center gap-2 text-ink-soft">
              <IcMail width={17} height={17} className="text-brand-600" />
              <a className="link" href="mailto:hello@rillow.ru">hello@rillow.ru</a>
            </span>
            <span className="inline-flex items-center gap-2 text-ink-mute">
              <IcClock width={17} height={17} />{t('contact.hours')}
            </span>
          </div>
        </div>
      </section>

      <section className="container-r py-10">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="rounded-2xl bg-white p-6 ring-1 ring-ink-line sm:p-8">
            {sent ? (
              <div className="py-8 text-center">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-good/12 text-good">
                  <IcCheck width={30} height={30} />
                </span>
                <h2 className="mt-5 text-[24px] font-extrabold">{t('contact.sent')}</h2>
                <p className="mx-auto mt-2 max-w-md text-[15px] text-ink-mute">{t('contact.sentText')}</p>
                <div className="mt-7 flex justify-center gap-3">
                  <button type="button" className="btn-ghost" onClick={() => { setSent(false); setForm({ ...form, message: '' }); }}>
                    {t('contact.another')}
                  </button>
                  <Link to="/" className="btn-primary">Rillow</Link>
                </div>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-5">
                <div>
                  <p className="label">{t('contact.dept')}</p>
                  <div className="flex flex-wrap gap-2">
                    {DEPTS.map((d) => (
                      <button key={d} type="button" onClick={() => setForm({ ...form, dept: d })}
                        className={`chip ${form.dept === d ? 'chip-on' : ''}`}>
                        {t(`contact.${d}`)}
                      </button>
                    ))}
                  </div>
                </div>

                {form.dept === 'complaint' && (
                  <p className="flex gap-2 rounded-xl2 bg-brand-50 px-4 py-3 text-[13px] leading-relaxed text-brand-800">
                    <IcWarn width={16} height={16} className="mt-0.5 shrink-0" />
                    {t('contact.complaintNote')}
                  </p>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="ct-name">{t('auth.name')}</label>
                    <input id="ct-name" className="field" required value={form.name} onChange={set('name')} />
                  </div>
                  <div>
                    <label className="label" htmlFor="ct-email">{t('auth.email')}</label>
                    <input id="ct-email" type="email" className="field" required value={form.email} onChange={set('email')} />
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="ct-phone">
                    {t('auth.phone')} <span className="font-normal text-ink-mute">({t('common.optional')})</span>
                  </label>
                  <input id="ct-phone" type="tel" className="field" value={form.phone} onChange={set('phone')} />
                </div>
                <div>
                  <label className="label" htmlFor="ct-msg">{t('contact.message')}</label>
                  <textarea id="ct-msg" rows={6} required className="field resize-y" placeholder={t('contact.messagePh')}
                    value={form.message} onChange={set('message')} />
                </div>

                <button type="submit" className="btn-primary">{t('contact.send')}</button>

                <p className="flex gap-2 text-[12.5px] leading-relaxed text-ink-mute">
                  <IcInfo width={15} height={15} className="mt-0.5 shrink-0" />
                  {lang === 'en'
                    ? 'This is a demonstration site: messages are stored in your browser and are not delivered to anyone.'
                    : 'Это демонстрационный сайт: сообщения сохраняются в вашем браузере и никому не отправляются.'}
                </p>
              </form>
            )}
          </div>

          <aside className="space-y-6">
            <div className="rounded-2xl bg-white p-5 ring-1 ring-ink-line">
              <h2 className="text-[17px] font-extrabold">{t('contact.offices')}</h2>
              <ul className="mt-4 space-y-3">
                {offices.map((c) => (
                  <li key={c.id} className="flex items-start gap-2.5 text-[14px]">
                    <IcPin width={16} height={16} className="mt-0.5 shrink-0 text-brand-600" />
                    <div className="min-w-0">
                      <p className="font-semibold">{lang === 'en' ? c.en : c.ru}</p>
                      <p className="text-[12.5px] text-ink-mute">
                        {specialists.filter((s) => s.cityId === c.id).length} {t('spec.title').toLowerCase()}
                      </p>
                    </div>
                    <Link to={`/search?city=${c.id}`} className="ml-auto shrink-0 text-[13px] font-semibold text-brand-700">
                      {t('cta.more')}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-ink p-5 text-white">
              <h2 className="text-[17px] font-extrabold">{t('spec.salary')}</h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-white/75">{t('spec.salaryNote')}</p>
              <Link to="/specialists" className="btn mt-4 bg-white px-4 text-[14px] text-ink hover:bg-white/90">
                {t('spec.title')}
              </Link>
            </div>
          </aside>
        </div>
      </section>

      <section className="container-r py-6">
        <h2 className="sec-title">{t('contact.faq')}</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {faq.map(([q, a]) => (
            <details key={q} className="group rounded-2xl bg-white p-5 ring-1 ring-ink-line">
              <summary className="cursor-pointer list-none text-[16px] font-extrabold marker:hidden">
                {q}
                <span className="float-right text-ink-mute transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-[14.5px] leading-relaxed text-ink-mute">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
