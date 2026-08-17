import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { readLS, writeLS } from './lib/storage';
import { setFormatLang } from './lib/format';
import { EXTRA } from './i18nExtra';

/**
 * Tiny i18n. Keys are dotted; `t('a.b')` falls back to the key itself so a
 * missing string is visible in development rather than silently empty.
 */
const DICT = {
  ru: {
    'brand.tagline': 'Честная недвижимость',
    'nav.buy': 'Купить', 'nav.rent': 'Аренда', 'nav.sell': 'Продать', 'nav.mortgage': 'Ипотека',
    'nav.specialists': 'Специалисты', 'nav.about': 'О Rillow', 'nav.journal': 'Журнал',
    'nav.saved': 'Избранное', 'nav.compare': 'Сравнение', 'nav.menu': 'Меню', 'nav.close': 'Закрыть',
    'nav.newbuild': 'Новостройки', 'nav.houses': 'Дома',

    'cta.book': 'Записаться на показ', 'cta.bookShort': 'На показ', 'cta.ask': 'Задать вопрос',
    'cta.more': 'Подробнее', 'cta.showAll': 'Показать все', 'cta.apply': 'Показать', 'cta.reset': 'Сбросить',
    'cta.save': 'Сохранить', 'cta.saved': 'Сохранено', 'cta.share': 'Поделиться', 'cta.print': 'Печать',
    'cta.compare': 'Сравнить', 'cta.back': 'Назад', 'cta.send': 'Отправить', 'cta.cancel': 'Отмена',
    'cta.callback': 'Заказать звонок', 'cta.calculate': 'Рассчитать', 'cta.copy': 'Скопировать ссылку',
    'cta.copied': 'Ссылка скопирована',

    'search.placeholder': 'Город, район, метро или адрес',
    'search.placeholderShort': 'Город, район, метро',
    'search.button': 'Найти', 'search.filters': 'Фильтры', 'search.sort': 'Сортировка',
    'search.results': 'объектов', 'search.noResults': 'Ничего не найдено',
    'search.noResultsHint': 'Попробуйте расширить радиус, убрать часть фильтров или изменить диапазон цены.',
    'search.saveSearch': 'Сохранить поиск', 'search.searchSaved': 'Поиск сохранён',
    'search.map': 'Карта', 'search.list': 'Список', 'search.both': 'Карта и список',
    'search.drawArea': 'Искать в этой области', 'search.pageOf': 'из',

    'filter.dealType': 'Тип сделки', 'filter.sale': 'Купить', 'filter.rent': 'Снять',
    'filter.price': 'Цена', 'filter.priceFrom': 'от', 'filter.priceTo': 'до',
    'filter.rooms': 'Комнаты', 'filter.studio': 'Студия', 'filter.area': 'Площадь, м²',
    'filter.type': 'Тип объекта', 'filter.floor': 'Этаж', 'filter.floorNotFirst': 'Не первый',
    'filter.floorNotLast': 'Не последний', 'filter.buildYear': 'Год постройки',
    'filter.renovation': 'Ремонт', 'filter.features': 'Особенности', 'filter.metro': 'До метро, мин',
    'filter.city': 'Город', 'filter.district': 'Район', 'filter.more': 'Ещё фильтры',
    'filter.verifiedOnly': 'Только проверенные документы',
    'filter.noEncumbrance': 'Без обременений',
    'filter.belowMarket': 'Дешевле среднего по району',
    'filter.any': 'Любой', 'filter.applied': 'фильтров',

    'sort.relevance': 'По рейтингу Rillow', 'sort.priceAsc': 'Дешевле', 'sort.priceDesc': 'Дороже',
    'sort.newest': 'Новые', 'sort.areaDesc': 'Больше площадь', 'sort.perM2': 'Цена за м²',
    'sort.daysAsc': 'Меньше дней в продаже',

    'card.perMonth': '/мес', 'card.perM2': '₽/м²', 'card.floorOf': 'эт. из',
    'card.reserved': 'Бронь', 'card.new': 'Новое', 'card.priceCut': 'Цена снижена',
    'card.verified': 'Документы проверены', 'card.belowDistrict': 'ниже среднего по району',
    'card.aboveDistrict': 'выше среднего по району', 'card.daysOnMarket': 'дней в продаже',

    'listing.about': 'Об объекте', 'listing.facts': 'Характеристики', 'listing.history': 'История цены',
    'listing.transparency': 'Прозрачность сделки', 'listing.location': 'Расположение',
    'listing.plan': 'Планировка', 'listing.mortgage': 'Ипотека', 'listing.specialist': 'Ваш специалист',
    'listing.similar': 'Похожие объекты', 'listing.estimate': 'Оценка Rillow',
    'listing.estimateNote': 'Статистическая модель, а не заключение оценщика. Показываем интервал.',
    'listing.views': 'просмотров', 'listing.saves': 'в избранном',
    'listing.showings30': 'показов за 30 дней', 'listing.offers30': 'предложений за 30 дней',
    'listing.docsVerified': 'Документы проверены юристами Rillow',
    'listing.docsPending': 'Документы на проверке',
    'listing.owner': 'Собственник', 'listing.developer': 'Застройщик', 'listing.agency': 'Агентство',
    'listing.ownersCount': 'собственников', 'listing.ownedSince': 'в собственности с',
    'listing.encumbrance': 'Обременение', 'listing.encumbranceNone': 'Обременений нет',
    'listing.mortgageEnc': 'ипотека банка', 'listing.shareEnc': 'доля несовершеннолетнего',
    'listing.registered': 'зарегистрировано человек', 'listing.altDeal': 'Альтернативная сделка',
    'listing.altDealYes': 'да — продавец подбирает встречный вариант', 'listing.altDealNo': 'нет — свободная продажа',
    'listing.cadastral': 'Кадастровый номер', 'listing.lastCheck': 'Последняя проверка',
    'listing.deposit': 'Залог', 'listing.utilities': 'Коммунальные, в среднем', 'listing.hoa': 'Обслуживание дома',
    'listing.notFound': 'Объект не найден', 'listing.backToSearch': 'Вернуться к поиску',
    'listing.photos': 'фото', 'listing.of': 'из',

    'facts.area': 'Общая площадь', 'facts.living': 'Жилая', 'facts.kitchen': 'Кухня',
    'facts.floor': 'Этаж', 'facts.ceiling': 'Потолки', 'facts.built': 'Год постройки',
    'facts.walls': 'Материал стен', 'facts.renovation': 'Ремонт', 'facts.bath': 'Санузел',
    'facts.separate': 'раздельный', 'facts.combined': 'совмещённый', 'facts.land': 'Участок',
    'facts.type': 'Тип', 'facts.rooms': 'Комнат', 'facts.metro': 'Метро', 'facts.complex': 'ЖК',
    'facts.id': 'Номер объекта', 'facts.listed': 'Опубликовано',

    'book.title': 'Записаться на показ',
    'book.subtitle': 'Показ проводит штатный специалист Rillow. Он на окладе — процента со сделки не получает.',
    'book.date': 'Дата', 'book.time': 'Время', 'book.name': 'Имя', 'book.phone': 'Телефон',
    'book.email': 'Email', 'book.comment': 'Комментарий', 'book.commentPh': 'Что важно посмотреть или уточнить?',
    'book.online': 'Онлайн-показ по видео', 'book.inPerson': 'Личный показ',
    'book.confirm': 'Подтвердить запись', 'book.done': 'Показ забронирован',
    'book.doneText': 'Специалист свяжется с вами для подтверждения. Обычное время ответа —',
    'book.min': 'мин', 'book.myBookings': 'Мои показы', 'book.noSlots': 'Выберите дату и время',
    'book.today': 'Сегодня', 'book.tomorrow': 'Завтра',

    'saved.title': 'Избранное', 'saved.homes': 'Объекты', 'saved.searches': 'Сохранённые поиски',
    'saved.bookings': 'Записи на показ', 'saved.empty': 'Пока пусто',
    'saved.emptyHomes': 'Нажмите на сердечко в карточке объекта, чтобы сохранить его здесь.',
    'saved.emptySearches': 'Сохраните поиск, чтобы быстро возвращаться к нему.',
    'saved.emptyBookings': 'Здесь появятся ваши записи на показ.',
    'saved.remove': 'Убрать', 'saved.open': 'Открыть',

    'compare.title': 'Сравнение объектов', 'compare.empty': 'Добавьте объекты для сравнения',
    'compare.emptyHint': 'Нажмите «Сравнить» в карточке объекта — до 4 объектов.',
    'compare.add': 'В сравнение', 'compare.added': 'В сравнении', 'compare.clear': 'Очистить',
    'compare.best': 'лучшее значение',

    'home.heroTitle': 'Недвижимость без скрытых мотивов',
    'home.heroSub': 'Показы проводят штатные специалисты Rillow на окладе. Их доход не зависит от того, купите вы этот объект — или не купите ничего.',
    'home.buy': 'Купить', 'home.rent': 'Снять', 'home.sell': 'Продать',
    'home.featured': 'Свежие объекты', 'home.featuredSub': 'Каждый объект показывает штатный специалист Rillow',
    'home.cities': 'Города', 'home.citiesSub': 'Мы работаем там, где есть наши специалисты',
    'home.how': 'Как это работает', 'home.why': 'Почему Rillow',
    'home.valueProp1': 'Специалисты на окладе',
    'home.valueProp1Text': 'Никакого процента со сделки. Специалист может честно сказать «не берите» — и ничего не потеряет.',
    'home.valueProp2': 'Полная история цены',
    'home.valueProp2Text': 'Каждое изменение цены и срок экспозиции — открыто, по кадастровому номеру, без обнуления счётчика.',
    'home.valueProp3': 'Проверенные документы',
    'home.valueProp3Text': 'Юристы Rillow проверяют собственность, обременения и зарегистрированных до публикации.',
    'home.valueProp4': 'Цена в контексте',
    'home.valueProp4Text': 'Показываем, насколько объект дороже или дешевле среднего по району. Даже когда это невыгодно продавцу.',
    'home.step1': 'Выбираете объект', 'home.step1Text': 'Фильтры, карта, полная история цены и проверка документов.',
    'home.step2': 'Записываетесь на показ', 'home.step2Text': 'Слот на завтра или онлайн-показ по видео — за минуту.',
    'home.step3': 'Идёте со специалистом', 'home.step3Text': 'Он на окладе. Расскажет и о недостатках тоже.',
    'home.step4': 'Выходите на сделку', 'home.step4Text': 'Юрист, ипотека, расчёты и регистрация — внутри Rillow.',
    'home.journal': 'Из Журнала', 'home.estimateTitle': 'Сколько стоит ваша квартира?',
    'home.estimateSub': 'Оценка Rillow за 30 секунд — бесплатно и без звонка «оценщика».',
    'home.stat1': 'объектов в базе', 'home.stat2': 'специалистов на окладе',
    'home.stat3': 'средний ответ', 'home.stat4': 'средняя оценка показа',

    'sell.title': 'Продать с Rillow', 'sell.sub': 'Узнайте цену, получите план продажи и специалиста на окладе.',
    'sell.calcTitle': 'Оценка Rillow', 'sell.calcSub': 'Заполните пять полей — покажем диапазон и сопоставимые объекты.',
    'sell.result': 'Оценочный диапазон', 'sell.mid': 'Средняя оценка',
    'sell.comparables': 'Сопоставимые объекты в районе',
    'sell.disclaimer': 'Оценка носит информационный характер и не является отчётом об оценке. Для сделки и банка требуется независимая оценка.',
    'sell.plan': 'Что делает Rillow', 'sell.fee': 'Комиссия',
    'sell.feeText': 'Фиксированная стоимость пакета вместо процента: вы знаете сумму до начала работы.',

    'rent.title': 'Аренда без комиссии', 'rent.sub': 'Показ проводит штатный специалист. Комиссию с арендатора не берём.',
    'mortgage.title': 'Ипотечный калькулятор', 'mortgage.sub': 'Платёж, переплата и график — без регистрации.',
    'mortgage.price': 'Стоимость объекта', 'mortgage.down': 'Первоначальный взнос',
    'mortgage.term': 'Срок, лет', 'mortgage.rate': 'Ставка, %', 'mortgage.monthly': 'Ежемесячный платёж',
    'mortgage.total': 'Общая выплата', 'mortgage.overpay': 'Переплата', 'mortgage.loan': 'Сумма кредита',
    'mortgage.income': 'Рекомендуемый доход', 'mortgage.schedule': 'График платежей',
    'mortgage.year': 'Год', 'mortgage.principal': 'Основной долг', 'mortgage.interest': 'Проценты',
    'mortgage.balance': 'Остаток', 'mortgage.programs': 'Программы',
    'mortgage.demoNote': 'Ставки приведены как демонстрационные ориентиры и не являются офертой. Актуальные условия уточняйте в банке.',
    'mortgage.affordability': 'Сколько я могу себе позволить',
    'mortgage.monthlyIncome': 'Доход в месяц', 'mortgage.obligations': 'Текущие платежи',
    'mortgage.canAfford': 'Комфортный бюджет покупки',

    'spec.title': 'Специалисты по показам', 'spec.role': 'Специалист по показам', 'spec.sub': 'Штатные сотрудники Rillow на окладе. Не риелторы на комиссии.',
    'spec.showings': 'показов', 'spec.years': 'лет в Rillow', 'spec.rating': 'рейтинг',
    'spec.languages': 'Языки', 'spec.specialties': 'Специализация', 'spec.responds': 'отвечает за',
    'spec.book': 'Записаться', 'spec.salary': 'Оклад, не комиссия',
    'spec.salaryNote': 'Доход специалиста не зависит от цены и факта сделки.',
    'spec.allCities': 'Все города', 'spec.reviews': 'отзывов',

    'about.title': 'Мы убрали процент из уравнения',
    'about.sub': 'Rillow — маркетплейс недвижимости, где человек, который показывает вам квартиру, не зарабатывает на том, купите вы её или нет.',
    'about.problem': 'Проблема', 'about.answer': 'Что мы сделали', 'about.promise': 'Наши обязательства',
    'about.compare': 'Rillow и классическое агентство',
    'about.traditional': 'Классическое агентство', 'about.rillow': 'Rillow',

    'journal.title': 'Журнал', 'journal.sub': 'Как устроен рынок и как на нём не переплатить.',
    'journal.read': 'мин чтения', 'journal.all': 'Все материалы', 'journal.more': 'Ещё материалы',

    'footer.company': 'Компания', 'footer.services': 'Сервисы', 'footer.help': 'Помощь',
    'footer.legal': 'Правовая информация', 'footer.rights': 'Все права защищены.',
    'footer.demoNote': 'Демонстрационный проект. Объекты, цены и специалисты вымышлены.',
    'footer.contacts': 'Контакты', 'footer.careers': 'Вакансии', 'footer.press': 'Пресса',
    'footer.terms': 'Условия использования', 'footer.privacy': 'Конфиденциальность',
    'footer.cookies': 'Cookie', 'footer.support': 'Поддержка', 'footer.faq': 'Вопросы и ответы',

    'common.from': 'от', 'common.to': 'до', 'common.rub': '₽', 'common.m2': 'м²',
    'common.min': 'мин', 'common.year': 'г.', 'common.years': 'лет', 'common.floor': 'этаж',
    'common.loading': 'Загрузка…', 'common.all': 'Все', 'common.yes': 'Да', 'common.no': 'Нет',
    'common.showMore': 'Показать ещё', 'common.error': 'Что-то пошло не так',
    'common.page': 'Страница', 'common.demo': 'Демо',
    'common.walk': 'пешком', 'common.transport': 'на транспорте',
  },

  en: {
    'brand.tagline': 'Honest real estate',
    'nav.buy': 'Buy', 'nav.rent': 'Rent', 'nav.sell': 'Sell', 'nav.mortgage': 'Mortgage',
    'nav.specialists': 'Specialists', 'nav.about': 'About', 'nav.journal': 'Journal',
    'nav.saved': 'Saved', 'nav.compare': 'Compare', 'nav.menu': 'Menu', 'nav.close': 'Close',
    'nav.newbuild': 'New developments', 'nav.houses': 'Houses',

    'cta.book': 'Book a viewing', 'cta.bookShort': 'Book', 'cta.ask': 'Ask a question',
    'cta.more': 'Details', 'cta.showAll': 'Show all', 'cta.apply': 'Show results', 'cta.reset': 'Reset',
    'cta.save': 'Save', 'cta.saved': 'Saved', 'cta.share': 'Share', 'cta.print': 'Print',
    'cta.compare': 'Compare', 'cta.back': 'Back', 'cta.send': 'Send', 'cta.cancel': 'Cancel',
    'cta.callback': 'Request a call', 'cta.calculate': 'Calculate', 'cta.copy': 'Copy link',
    'cta.copied': 'Link copied',

    'search.placeholder': 'City, district, metro or address',
    'search.placeholderShort': 'City, district, metro',
    'search.button': 'Search', 'search.filters': 'Filters', 'search.sort': 'Sort',
    'search.results': 'homes', 'search.noResults': 'Nothing found',
    'search.noResultsHint': 'Try widening the area, removing a filter or changing the price range.',
    'search.saveSearch': 'Save search', 'search.searchSaved': 'Search saved',
    'search.map': 'Map', 'search.list': 'List', 'search.both': 'Map and list',
    'search.drawArea': 'Search this area', 'search.pageOf': 'of',

    'filter.dealType': 'Deal type', 'filter.sale': 'Buy', 'filter.rent': 'Rent',
    'filter.price': 'Price', 'filter.priceFrom': 'from', 'filter.priceTo': 'to',
    'filter.rooms': 'Rooms', 'filter.studio': 'Studio', 'filter.area': 'Area, m²',
    'filter.type': 'Property type', 'filter.floor': 'Floor', 'filter.floorNotFirst': 'Not ground floor',
    'filter.floorNotLast': 'Not top floor', 'filter.buildYear': 'Year built',
    'filter.renovation': 'Condition', 'filter.features': 'Features', 'filter.metro': 'To metro, min',
    'filter.city': 'City', 'filter.district': 'District', 'filter.more': 'More filters',
    'filter.verifiedOnly': 'Verified documents only',
    'filter.noEncumbrance': 'No encumbrances',
    'filter.belowMarket': 'Below district average',
    'filter.any': 'Any', 'filter.applied': 'filters',

    'sort.relevance': 'Rillow score', 'sort.priceAsc': 'Price: low to high', 'sort.priceDesc': 'Price: high to low',
    'sort.newest': 'Newest', 'sort.areaDesc': 'Largest area', 'sort.perM2': 'Price per m²',
    'sort.daysAsc': 'Fewest days listed',

    'card.perMonth': '/mo', 'card.perM2': '₽/m²', 'card.floorOf': 'floor of',
    'card.reserved': 'Reserved', 'card.new': 'New', 'card.priceCut': 'Price cut',
    'card.verified': 'Docs verified', 'card.belowDistrict': 'below district average',
    'card.aboveDistrict': 'above district average', 'card.daysOnMarket': 'days listed',

    'listing.about': 'About this home', 'listing.facts': 'Facts and features', 'listing.history': 'Price history',
    'listing.transparency': 'Deal transparency', 'listing.location': 'Location',
    'listing.plan': 'Floor plan', 'listing.mortgage': 'Mortgage', 'listing.specialist': 'Your specialist',
    'listing.similar': 'Similar homes', 'listing.estimate': 'Rillow Estimate',
    'listing.estimateNote': 'A statistical model, not an appraisal. We show a range on purpose.',
    'listing.views': 'views', 'listing.saves': 'saves',
    'listing.showings30': 'viewings in 30 days', 'listing.offers30': 'offers in 30 days',
    'listing.docsVerified': 'Documents verified by Rillow legal',
    'listing.docsPending': 'Documents under review',
    'listing.owner': 'Private owner', 'listing.developer': 'Developer', 'listing.agency': 'Agency',
    'listing.ownersCount': 'owners on title', 'listing.ownedSince': 'owned since',
    'listing.encumbrance': 'Encumbrance', 'listing.encumbranceNone': 'No encumbrances',
    'listing.mortgageEnc': 'bank mortgage', 'listing.shareEnc': 'minor’s share',
    'listing.registered': 'people registered', 'listing.altDeal': 'Chain deal',
    'listing.altDealYes': 'yes — seller is buying onward', 'listing.altDealNo': 'no — vacant sale',
    'listing.cadastral': 'Cadastral number', 'listing.lastCheck': 'Last verified',
    'listing.deposit': 'Deposit', 'listing.utilities': 'Utilities, average', 'listing.hoa': 'Building service fee',
    'listing.notFound': 'Listing not found', 'listing.backToSearch': 'Back to search',
    'listing.photos': 'photos', 'listing.of': 'of',

    'facts.area': 'Total area', 'facts.living': 'Living area', 'facts.kitchen': 'Kitchen',
    'facts.floor': 'Floor', 'facts.ceiling': 'Ceilings', 'facts.built': 'Year built',
    'facts.walls': 'Construction', 'facts.renovation': 'Condition', 'facts.bath': 'Bathroom',
    'facts.separate': 'separate', 'facts.combined': 'combined', 'facts.land': 'Plot',
    'facts.type': 'Type', 'facts.rooms': 'Rooms', 'facts.metro': 'Metro', 'facts.complex': 'Development',
    'facts.id': 'Listing ID', 'facts.listed': 'Listed',

    'book.title': 'Book a viewing',
    'book.subtitle': 'Your viewing is run by a salaried Rillow specialist. No commission on the sale.',
    'book.date': 'Date', 'book.time': 'Time', 'book.name': 'Name', 'book.phone': 'Phone',
    'book.email': 'Email', 'book.comment': 'Comment', 'book.commentPh': 'Anything specific you want checked?',
    'book.online': 'Live video viewing', 'book.inPerson': 'In-person viewing',
    'book.confirm': 'Confirm booking', 'book.done': 'Viewing booked',
    'book.doneText': 'Your specialist will confirm shortly. Typical response time —',
    'book.min': 'min', 'book.myBookings': 'My viewings', 'book.noSlots': 'Pick a date and time',
    'book.today': 'Today', 'book.tomorrow': 'Tomorrow',

    'saved.title': 'Saved', 'saved.homes': 'Homes', 'saved.searches': 'Saved searches',
    'saved.bookings': 'Viewings', 'saved.empty': 'Nothing here yet',
    'saved.emptyHomes': 'Tap the heart on any listing to keep it here.',
    'saved.emptySearches': 'Save a search to come back to it in one click.',
    'saved.emptyBookings': 'Your booked viewings will appear here.',
    'saved.remove': 'Remove', 'saved.open': 'Open',

    'compare.title': 'Compare homes', 'compare.empty': 'Nothing to compare yet',
    'compare.emptyHint': 'Hit “Compare” on a listing card — up to 4 homes.',
    'compare.add': 'Compare', 'compare.added': 'In compare', 'compare.clear': 'Clear',
    'compare.best': 'best value',

    'home.heroTitle': 'Real estate without hidden motives',
    'home.heroSub': 'Viewings are run by salaried Rillow specialists. Their pay does not change whether you buy this home — or nothing at all.',
    'home.buy': 'Buy', 'home.rent': 'Rent', 'home.sell': 'Sell',
    'home.featured': 'Fresh listings', 'home.featuredSub': 'Every home shown by a salaried Rillow specialist',
    'home.cities': 'Cities', 'home.citiesSub': 'We operate where our specialists are',
    'home.how': 'How it works', 'home.why': 'Why Rillow',
    'home.valueProp1': 'Specialists on salary',
    'home.valueProp1Text': 'No commission on the deal. A specialist can honestly say “don’t buy this” and lose nothing.',
    'home.valueProp2': 'Full price history',
    'home.valueProp2Text': 'Every price change and the real days-on-market, tracked by cadastral number — no counter resets.',
    'home.valueProp3': 'Verified documents',
    'home.valueProp3Text': 'Rillow lawyers check title, encumbrances and registered residents before a listing goes live.',
    'home.valueProp4': 'Price in context',
    'home.valueProp4Text': 'We show how far above or below the district average a home is priced. Even when the seller would rather we didn’t.',
    'home.step1': 'Find a home', 'home.step1Text': 'Filters, map, full price history and document checks.',
    'home.step2': 'Book a viewing', 'home.step2Text': 'A slot tomorrow or a live video tour — in under a minute.',
    'home.step3': 'Go with a specialist', 'home.step3Text': 'They are on salary. They will tell you the downsides too.',
    'home.step4': 'Close the deal', 'home.step4Text': 'Lawyer, mortgage, settlement and registration — all inside Rillow.',
    'home.journal': 'From the Journal', 'home.estimateTitle': 'What is your home worth?',
    'home.estimateSub': 'A Rillow Estimate in 30 seconds — free, and no “valuer” calling you back.',
    'home.stat1': 'homes listed', 'home.stat2': 'salaried specialists',
    'home.stat3': 'average reply', 'home.stat4': 'average viewing rating',

    'sell.title': 'Sell with Rillow', 'sell.sub': 'Get a price, a selling plan and a specialist who is paid a salary.',
    'sell.calcTitle': 'Rillow Estimate', 'sell.calcSub': 'Five fields — we show a range and comparable homes.',
    'sell.result': 'Estimated range', 'sell.mid': 'Mid estimate',
    'sell.comparables': 'Comparable homes in the district',
    'sell.disclaimer': 'This estimate is informational and is not a valuation report. Banks and transactions require an independent appraisal.',
    'sell.plan': 'What Rillow does', 'sell.fee': 'Our fee',
    'sell.feeText': 'A fixed package price instead of a percentage: you know the number before we start.',

    'rent.title': 'Renting, no tenant fee', 'rent.sub': 'Viewings run by salaried specialists. We charge tenants nothing.',
    'mortgage.title': 'Mortgage calculator', 'mortgage.sub': 'Payment, overpayment and schedule — no sign-up.',
    'mortgage.price': 'Property price', 'mortgage.down': 'Down payment',
    'mortgage.term': 'Term, years', 'mortgage.rate': 'Rate, %', 'mortgage.monthly': 'Monthly payment',
    'mortgage.total': 'Total paid', 'mortgage.overpay': 'Overpayment', 'mortgage.loan': 'Loan amount',
    'mortgage.income': 'Recommended income', 'mortgage.schedule': 'Amortisation',
    'mortgage.year': 'Year', 'mortgage.principal': 'Principal', 'mortgage.interest': 'Interest',
    'mortgage.balance': 'Balance', 'mortgage.programs': 'Programmes',
    'mortgage.demoNote': 'Rates shown are illustrative demo figures, not an offer. Confirm current terms with the bank.',
    'mortgage.affordability': 'What can I afford',
    'mortgage.monthlyIncome': 'Monthly income', 'mortgage.obligations': 'Existing payments',
    'mortgage.canAfford': 'Comfortable purchase budget',

    'spec.title': 'Showing specialists', 'spec.role': 'Showing specialist', 'spec.sub': 'Rillow employees on a salary. Not agents on commission.',
    'spec.showings': 'viewings', 'spec.years': 'years at Rillow', 'spec.rating': 'rating',
    'spec.languages': 'Languages', 'spec.specialties': 'Focus', 'spec.responds': 'replies in',
    'spec.book': 'Book', 'spec.salary': 'Salary, not commission',
    'spec.salaryNote': 'Their income does not depend on the price or on the deal closing.',
    'spec.allCities': 'All cities', 'spec.reviews': 'reviews',

    'about.title': 'We took the percentage out of the equation',
    'about.sub': 'Rillow is a real estate marketplace where the person showing you a home earns nothing from whether you buy it.',
    'about.problem': 'The problem', 'about.answer': 'What we changed', 'about.promise': 'Our commitments',
    'about.compare': 'Rillow vs a traditional agency',
    'about.traditional': 'Traditional agency', 'about.rillow': 'Rillow',

    'journal.title': 'Journal', 'journal.sub': 'How the market works, and how not to overpay in it.',
    'journal.read': 'min read', 'journal.all': 'All articles', 'journal.more': 'More articles',

    'footer.company': 'Company', 'footer.services': 'Services', 'footer.help': 'Help',
    'footer.legal': 'Legal', 'footer.rights': 'All rights reserved.',
    'footer.demoNote': 'Demonstration project. Listings, prices and specialists are fictional.',
    'footer.contacts': 'Contact', 'footer.careers': 'Careers', 'footer.press': 'Press',
    'footer.terms': 'Terms of use', 'footer.privacy': 'Privacy',
    'footer.cookies': 'Cookies', 'footer.support': 'Support', 'footer.faq': 'FAQ',

    'common.from': 'from', 'common.to': 'to', 'common.rub': '₽', 'common.m2': 'm²',
    'common.min': 'min', 'common.year': '', 'common.years': 'years', 'common.floor': 'floor',
    'common.loading': 'Loading…', 'common.all': 'All', 'common.yes': 'Yes', 'common.no': 'No',
    'common.showMore': 'Show more', 'common.error': 'Something went wrong',
    'common.page': 'Page', 'common.demo': 'Demo',
    'common.walk': 'walk', 'common.transport': 'by transport',
  },
};

Object.assign(DICT.ru, EXTRA.ru);
Object.assign(DICT.en, EXTRA.en);

const I18nCtx = createContext(null);

/**
 * Storage key is versioned. Early builds saved 'en' for anyone whose browser
 * locale was English; bumping the key retires those values once so everybody
 * starts on Russian, while a deliberate choice made from here on still sticks.
 */
const LANG_KEY = 'rillow.lang.v2';

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => {
    // Russian is the default for everyone. The site serves the Russian market,
    // so an English browser locale is not a reason to switch — only an explicit
    // choice the visitor made previously (and kept in storage) overrides it.
    const saved = readLS(LANG_KEY, null);
    if (saved === 'ru' || saved === 'en') return saved;
    return 'ru';
  });

  // Set synchronously so the very first render already formats in the right
  // language — an effect would run after the numbers are painted.
  setFormatLang(lang);

  useEffect(() => {
    writeLS(LANG_KEY, lang);
    if (typeof document !== 'undefined') document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(() => ({
    lang,
    setLang,
    toggle: () => setLang((l) => (l === 'ru' ? 'en' : 'ru')),
    t: (key, vars) => {
      let s = DICT[lang][key] ?? DICT.ru[key] ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
      return s;
    },
    // pick the right field off a data record: field / fieldEn
    f: (obj, field) => {
      if (!obj) return '';
      if (lang === 'en') {
        const en = obj[`${field}En`];
        if (en !== undefined && en !== null && en !== '') return en;
      }
      return obj[field];
    },
  }), [lang]);

  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nCtx);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
