import { Link } from 'react-router-dom';
import { LogoMark } from '../components/Logo';
import { IcCheck, IcClose, IcWarn } from '../components/Icons';
import { useI18n } from '../i18n';
import { listings, specialists } from '../lib/filters';
import { num } from '../lib/format';

export default function About() {
  const { t, lang } = useI18n();
  const en = lang === 'en';

  const problems = en
    ? [
      ['The agent is paid by the deal', 'A percentage of the price means two silent incentives: that you buy, and that you buy expensive.'],
      ['The listing hides its own history', 'Delist, repost, and the days-on-market counter goes back to zero. The price cut disappears with it.'],
      ['“Verified” means nothing specific', 'Portals rarely say who checked what, when, or against which register.'],
      ['Price has no context', 'A number on its own cannot tell you whether it is high, low, or ordinary for that street.'],
    ]
    : [
      ['Риелтору платят за сделку', 'Процент от цены — это два негласных стимула: чтобы вы купили и чтобы купили дороже.'],
      ['Объявление прячет свою историю', 'Снял, разместил заново — счётчик дней обнулился. Вместе с ним исчезло и снижение цены.'],
      ['«Проверено» ничего не значит', 'Площадки редко говорят, кто, когда и по каким реестрам проверял.'],
      ['У цены нет контекста', 'Сама по себе цифра не скажет, дорого это, дёшево или обычно для этой улицы.'],
    ];

  const answers = en
    ? [
      ['Salary, not commission', 'Showing specialists are Rillow employees on a fixed salary with a quality bonus. The deal price is not in their pay formula.'],
      ['History by cadastral number', 'Price changes and days-on-market follow the property, not the advert. Relisting changes nothing.'],
      ['A named check, with a date', 'Every listing states what was verified, by whom and when: title, encumbrances, registered residents, chain risk.'],
      ['Price against the district', 'We publish how far above or below the district average each home is priced — including when it embarrasses the seller.'],
    ]
    : [
      ['Оклад, а не комиссия', 'Специалисты по показам — сотрудники Rillow на фиксированном окладе с премией за качество. Цены сделки в их формуле дохода нет.'],
      ['История по кадастровому номеру', 'Изменения цены и срок экспозиции привязаны к объекту, а не к объявлению. Повторная публикация ничего не меняет.'],
      ['Проверка с именем и датой', 'В каждом объекте указано, что проверено, кем и когда: собственность, обременения, зарегистрированные, риск альтернативы.'],
      ['Цена относительно района', 'Публикуем отклонение от средней по району — в том числе когда это неудобно продавцу.'],
    ];

  const promises = en
    ? [
      'We will never take a percentage of your transaction as the specialist’s pay.',
      'We will show the full price history, including cuts, on every listing.',
      'We will tell you the downsides of a home before you ask.',
      'We will publish the price-versus-district figure whether or not it helps the seller.',
      'We will not charge tenants a viewing or agency fee.',
      'If we get something wrong, the correction is logged on the listing.',
    ]
    : [
      'Мы никогда не будем платить специалисту процент от вашей сделки.',
      'Мы покажем полную историю цены, включая снижения, по каждому объекту.',
      'Мы расскажем о недостатках объекта до того, как вы спросите.',
      'Мы опубликуем отклонение цены от средней по району независимо от того, выгодно ли это продавцу.',
      'Мы не берём с арендаторов плату за показ или комиссию агенту.',
      'Если мы ошиблись — правка фиксируется в карточке объекта.',
    ];

  const table = en
    ? [
      ['How the person showing you homes is paid', '% of the sale price', 'Fixed salary + quality bonus'],
      ['Whose side they are on', 'Whoever pays the commission', 'The client, by contract'],
      ['Days on market', 'Resets when relisted', 'Tracked by cadastral number'],
      ['Price history', 'Usually hidden', 'Published in full'],
      ['Price vs district average', 'Not shown', 'Shown on every listing'],
      ['Tenant fee', 'Often 50–100% of a month', 'None'],
      ['Seller fee', '2–5% of the price', 'Fixed package price'],
      ['Being told “don’t buy this”', 'Costs them money', 'Costs them nothing'],
    ]
    : [
      ['Как платят человеку, который показывает объект', '% от цены сделки', 'Оклад + премия за качество'],
      ['На чьей он стороне', 'На стороне того, кто платит комиссию', 'На стороне клиента, по договору'],
      ['Срок экспозиции', 'Обнуляется при переразмещении', 'Ведётся по кадастровому номеру'],
      ['История цены', 'Обычно скрыта', 'Публикуется полностью'],
      ['Цена относительно района', 'Не показывается', 'Показывается в каждом объекте'],
      ['Комиссия с арендатора', 'Часто 50–100% месяца', 'Нет'],
      ['Комиссия с продавца', '2–5% от цены', 'Фиксированная стоимость пакета'],
      ['Услышать «не берите это»', 'Стоит ему денег', 'Не стоит ему ничего'],
    ];

  return (
    <div className="pb-16">
      <section className="bg-ink">
        <div className="container-r py-16 sm:py-24">
          <LogoMark size={46} tile={false} color="#E4002B" />
          <h1 className="mt-6 max-w-4xl text-[34px] font-extrabold leading-[1.08] tracking-[-0.035em] text-white sm:text-[52px]">
            {t('about.title')}
          </h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-white/70 sm:text-[19px]">{t('about.sub')}</p>

          <div className="mt-10 grid grid-cols-2 gap-6 border-t border-white/10 pt-8 sm:grid-cols-4">
            {[
              [num(listings.length), t('home.stat1')],
              [num(specialists.length), t('home.stat2')],
              ['0%', en ? 'commission to specialists' : 'комиссии специалистам'],
              ['100%', en ? 'listings with price history' : 'объектов с историей цены'],
            ].map(([v, label]) => (
              <div key={label}>
                <p className="text-[26px] font-extrabold leading-none text-white sm:text-[30px]">{v}</p>
                <p className="mt-1.5 text-[12.5px] leading-tight text-white/60">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-r py-16">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <h2 className="flex items-center gap-2 text-[24px] font-extrabold">
              <IcWarn width={22} height={22} className="text-warn" />
              {t('about.problem')}
            </h2>
            <div className="mt-5 space-y-4">
              {problems.map(([title, text]) => (
                <div key={title} className="rounded-2xl bg-ink-bg/70 p-5">
                  <h3 className="text-[16px] font-extrabold">{title}</h3>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-ink-mute">{text}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="flex items-center gap-2 text-[24px] font-extrabold">
              <IcCheck width={22} height={22} className="text-brand-600" />
              {t('about.answer')}
            </h2>
            <div className="mt-5 space-y-4">
              {answers.map(([title, text]) => (
                <div key={title} className="rounded-2xl bg-white p-5 ring-1 ring-ink-line">
                  <h3 className="text-[16px] font-extrabold">{title}</h3>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-ink-mute">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container-r pb-16">
        <h2 className="sec-title">{t('about.compare')}</h2>
        <div className="mt-6 overflow-x-auto rounded-2xl ring-1 ring-ink-line">
          <table className="w-full min-w-[640px] text-left text-[14.5px]">
            <thead className="bg-ink-bg text-[12px] uppercase tracking-wide text-ink-mute">
              <tr>
                <th className="px-4 py-3 font-bold">{en ? 'Aspect' : 'Что сравниваем'}</th>
                <th className="px-4 py-3 font-bold">{t('about.traditional')}</th>
                <th className="px-4 py-3 font-bold text-brand-700">{t('about.rillow')}</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {table.map(([k, a, b]) => (
                <tr key={k} className="border-t border-ink-line">
                  <td className="px-4 py-3.5 font-semibold text-ink">{k}</td>
                  <td className="px-4 py-3.5 text-ink-mute">
                    <span className="inline-flex items-start gap-2">
                      <IcClose width={15} height={15} className="mt-0.5 shrink-0 text-warn" />{a}
                    </span>
                  </td>
                  <td className="bg-brand-50/40 px-4 py-3.5 font-medium text-ink">
                    <span className="inline-flex items-start gap-2">
                      <IcCheck width={15} height={15} className="mt-0.5 shrink-0 text-good" />{b}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[12.5px] text-ink-mute">
          {en
            ? 'The “traditional agency” column describes the common commission model, not every agency or agent. Plenty of individual agents work honestly inside it — our argument is with the incentive, not the people.'
            : 'Колонка «классическое агентство» описывает распространённую комиссионную модель, а не каждое агентство и не каждого риелтора. Многие работают честно и внутри неё — наш спор со стимулом, а не с людьми.'}
        </p>
      </section>

      <section id="promise" className="container-r pb-16">
        <div className="rounded-3xl bg-gradient-to-br from-brand-700 to-brand-900 p-8 text-white sm:p-12">
          <h2 className="text-[28px] font-extrabold sm:text-[34px]">{t('about.promise')}</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {promises.map((p) => (
              <li key={p} className="flex gap-3 text-[15px] leading-relaxed text-white/90">
                <IcCheck width={19} height={19} className="mt-0.5 shrink-0 text-brand-200" />
                {p}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/search" className="btn bg-white px-6 text-ink hover:bg-white/90">{t('nav.buy')}</Link>
            <Link to="/specialists" className="btn border border-white/30 px-6 text-white hover:bg-white/10">
              {t('spec.title')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
