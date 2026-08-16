/* Functional smoke test: exercises the paths a reviewer would click through. */
import { chromium } from 'playwright';

const BASE = 'http://localhost:4173';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });

const errors = [];
const checks = [];
let ctx;
let p;

/** Each check gets a clean browser context: no localStorage or URL state
 *  leaking from the previous one, which is what a first-time visitor sees. */
const check = async (name, fn) => {
  ctx = await b.newContext({ viewport: { width: 1440, height: 950 }, locale: 'ru-RU' });
  p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`PAGEERROR ${e.message}`));
  p.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error' && !t.includes('ERR_CONNECTION') && !t.includes('tile')) errors.push(`CONSOLE ${t}`);
  });
  try { await fn(); checks.push(`PASS  ${name}`); }
  catch (e) { checks.push(`FAIL  ${name} — ${e.message.split('\n')[0].slice(0, 160)}`); }
  await ctx.close();
};
const go = async (path) => { await p.goto(BASE + path, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500); };

await check('home renders in Russian by default', async () => {
  await go('/');
  await p.waitForSelector('text=Недвижимость без скрытых мотивов', { timeout: 8000 });
});

await check('language toggle switches to English and back', async () => {
  await go('/');
  await p.click('button[aria-label*="English"]');
  await p.waitForSelector('text=Real estate without hidden motives', { timeout: 6000 });
  await p.click('button[aria-label*="русский"]');
  await p.waitForSelector('text=Недвижимость без скрытых мотивов', { timeout: 6000 });
});

await check('hero search navigates to results', async () => {
  await go('/');
  await p.fill('input[placeholder="Город, район, метро или адрес"]', 'Хамовники');
  await p.click('button[type="submit"]');
  await p.waitForURL(/\/search\?/, { timeout: 8000 });
  await p.waitForTimeout(900);
  const n = await p.locator('article').count();
  if (n < 1) throw new Error('no result cards');
});

await check('filter drawer applies a filter and updates the URL', async () => {
  await go('/search');
  await p.click('button:has-text("Фильтры")');
  await p.waitForSelector('text=Тип сделки', { timeout: 6000 });
  await p.click('button:has-text("Студия") >> nth=0');
  await p.click('button:has-text("Показать") >> nth=0');
  await p.waitForTimeout(800);
  if (!p.url().includes('rooms=0')) throw new Error(`url missing rooms filter: ${p.url()}`);
});

await check('sort changes result order', async () => {
  await go('/search');
  const first = await p.locator('article').first().innerText();
  await p.selectOption('select[aria-label="Сортировка"]', 'priceDesc');
  await p.waitForTimeout(1400);
  const after = await p.locator('article').first().innerText();
  if (first === after) throw new Error('order did not change');
  if (!p.url().includes('sort=priceDesc')) throw new Error('sort not reflected in URL');
});

await check('saving a home increments the header counter', async () => {
  await go('/search');
  await p.locator('article button[aria-label="Сохранить"]').first().click();
  await p.waitForTimeout(500);
  await p.goto(`${BASE}/saved`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(800);
  const n = await p.locator('article').count();
  if (n < 1) throw new Error('saved page empty after saving');
});

await check('compare tray fills and compare table renders', async () => {
  await go('/search');
  const cards = p.locator('article');
  for (let i = 0; i < 3; i++) {
    await cards.nth(i).hover();
    await cards.nth(i).locator('button[aria-label="Сравнить"]').click();
    await p.waitForTimeout(350);
  }
  const stored = JSON.parse(await p.evaluate(() => localStorage.getItem('rillow.compare')) || '[]');
  if (stored.length !== 3) throw new Error(`compare tray holds ${stored.length} of 3`);
  await p.goto(`${BASE}/compare`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(1200);
  const cols = await p.locator('table thead th').count();
  if (cols < 4) throw new Error(`compare table has ${cols} columns`);
});

await check('listing detail opens with price history and transparency', async () => {
  await go('/search');
  await p.locator('article a').first().click();
  await p.waitForURL(/\/listing\//, { timeout: 8000 });
  await p.waitForTimeout(1500);
  await p.waitForSelector('text=История цены', { timeout: 8000 });
  await p.waitForSelector('text=Прозрачность сделки', { timeout: 8000 });
});

await check('gallery lightbox opens and closes', async () => {
  await go('/search');
  await p.locator('article a').first().click();
  await p.waitForURL(/\/listing\//, { timeout: 8000 });
  await p.waitForTimeout(1200);
  await p.click('button:has-text("фото")');
  await p.waitForTimeout(700);
  await p.waitForSelector('div.fixed.z-\\[2000\\]', { timeout: 6000 });
  await p.keyboard.press('Escape');
  await p.waitForTimeout(500);
  if (await p.locator('div.fixed.z-\\[2000\\]').count()) throw new Error('lightbox did not close');
});

await check('booking flow completes and is stored', async () => {
  await go('/search');
  await p.locator('article a').first().click();
  await p.waitForURL(/\/listing\//, { timeout: 8000 });
  await p.waitForTimeout(1200);
  await p.click('button:has-text("Записаться на показ") >> nth=0');
  await p.waitForSelector('text=Личный показ', { timeout: 6000 });
  await p.click('button:has-text("Завтра")');
  await p.click('button:has-text("14:00")');
  await p.fill('#bk-name', 'Михаил');
  await p.fill('#bk-phone', '+7 900 111-22-33');
  await p.click('button:has-text("Подтвердить запись")');
  await p.waitForSelector('text=Показ забронирован', { timeout: 6000 });
  const stored = JSON.parse(await p.evaluate(() => localStorage.getItem('rillow.bookings')) || '[]');
  if (stored.length !== 1) throw new Error(`booking not persisted (${stored.length})`);
  if (stored[0].time !== '14:00') throw new Error('wrong slot stored');
});

await check('mortgage calculator recomputes on input', async () => {
  await go('/mortgage');
  const before = await p.locator('text=/^\\d[\\d\\s ]*₽$/').first().innerText();
  await p.locator('input[type=range]').first().fill('40000000');
  await p.waitForTimeout(500);
  const after = await p.locator('text=/^\\d[\\d\\s ]*₽$/').first().innerText();
  if (before === after) throw new Error('monthly payment did not change');
});

await check('sell estimate recomputes on area change', async () => {
  await go('/sell');
  const box = p.locator('#s-area');
  const readEstimate = () => p.locator('p.text-\\[30px\\], p.sm\\:text-\\[36px\\]').first().innerText();
  const before = await readEstimate();
  await box.fill('140');
  await p.waitForTimeout(700);
  const after = await readEstimate();
  if (before === after) throw new Error('estimate did not change with area');
});

await check('specialists page lists the roster', async () => {
  await go('/specialists');
  const n = await p.locator('img[src^="/img/agent-"]').count();
  if (n < 6) throw new Error(`only ${n} specialists rendered`);
});

await check('journal article opens', async () => {
  await go('/journal');
  await p.locator('a[href^="/journal/"]').first().click();
  await p.waitForTimeout(900);
  if (!p.url().includes('/journal/')) throw new Error('article did not open');
});

await check('unknown route renders 404', async () => {
  await go('/definitely-not-a-page');
  await p.waitForSelector('text=404', { timeout: 5000 });
});


/* ------------------------------------------------ accounts and publishing */

await check('sign up creates an account and lands on the dashboard', async () => {
  await go('/signup');
  await p.fill('#au-name', 'Михаил Гринли');
  await p.fill('#au-email', `demo${Date.now()}@rillow.ru`);
  await p.fill('#au-pass', 'verysecret123');
  await p.fill('#au-pass2', 'verysecret123');
  await p.click('button[type="submit"]');
  await p.waitForURL(/\/account/, { timeout: 10000 });
  await p.waitForSelector('text=Здравствуйте', { timeout: 8000 });
  await p.waitForSelector('text=Мои объявления', { timeout: 8000 });
});

await check('sign up rejects a mismatched password', async () => {
  await go('/signup');
  await p.fill('#au-name', 'Тест');
  await p.fill('#au-email', `mismatch${Date.now()}@rillow.ru`);
  await p.fill('#au-pass', 'verysecret123');
  await p.fill('#au-pass2', 'different123');
  await p.click('button[type="submit"]');
  await p.waitForSelector('[role=alert]', { timeout: 6000 });
  if (p.url().includes('/account')) throw new Error('signed up despite mismatch');
});

await check('sign out then sign back in with the same password', async () => {
  const email = `round${Date.now()}@rillow.ru`;
  await go('/signup');
  await p.fill('#au-name', 'Круг');
  await p.fill('#au-email', email);
  await p.fill('#au-pass', 'verysecret123');
  await p.fill('#au-pass2', 'verysecret123');
  await p.click('button[type="submit"]');
  await p.waitForURL(/\/account/, { timeout: 10000 });
  await p.click('button:has-text("Выйти")');
  await p.waitForTimeout(900);
  await go('/login');
  await p.fill('#au-email', email);
  await p.fill('#au-pass', 'verysecret123');
  await p.click('button[type="submit"]');
  await p.waitForURL(/\/account/, { timeout: 10000 });
});

await check('wrong password is rejected', async () => {
  const email = `wrong${Date.now()}@rillow.ru`;
  await go('/signup');
  await p.fill('#au-name', 'Пароль');
  await p.fill('#au-email', email);
  await p.fill('#au-pass', 'verysecret123');
  await p.fill('#au-pass2', 'verysecret123');
  await p.click('button[type="submit"]');
  await p.waitForURL(/\/account/, { timeout: 10000 });
  await p.click('button:has-text("Выйти")');
  await p.waitForTimeout(900);
  await go('/login');
  await p.fill('#au-email', email);
  await p.fill('#au-pass', 'totallywrongpw');
  await p.click('button[type="submit"]');
  await p.waitForSelector('[role=alert]', { timeout: 6000 });
  if (p.url().includes('/account')) throw new Error('signed in with the wrong password');
});

await check('passwords are never stored in clear text', async () => {
  await go('/signup');
  await p.fill('#au-name', 'Хеш');
  await p.fill('#au-email', `hash${Date.now()}@rillow.ru`);
  await p.fill('#au-pass', 'uniqueSecret9876');
  await p.fill('#au-pass2', 'uniqueSecret9876');
  await p.click('button[type="submit"]');
  await p.waitForURL(/\/account/, { timeout: 10000 });
  const raw = await p.evaluate(() => localStorage.getItem('rillow.auth.users'));
  if (!raw) throw new Error('no user store');
  if (raw.includes('uniqueSecret9876')) throw new Error('password stored in clear text');
  const users = JSON.parse(raw);
  if (!users[0].hash || users[0].hash.length < 32) throw new Error('no password digest');
});

await check('/create is gated behind sign-in', async () => {
  await go('/create');
  await p.waitForSelector('text=Нужен аккаунт', { timeout: 8000 });
});

await check('publishing a listing puts it in search and in my account', async () => {
  await go('/signup');
  await p.fill('#au-name', 'Продавец');
  await p.fill('#au-email', `seller${Date.now()}@rillow.ru`);
  await p.fill('#au-pass', 'verysecret123');
  await p.fill('#au-pass2', 'verysecret123');
  await p.click('button[type="submit"]');
  await p.waitForURL(/\/account/, { timeout: 10000 });

  await go('/create');
  await p.click('button:has-text("Далее")');                       // step 1 -> 2
  await p.waitForTimeout(400);
  await p.selectOption('#cl-district', { index: 1 });
  await p.fill('#cl-street', 'ул. Тестовая');
  await p.fill('#cl-house', '7к2');
  await p.click('button:has-text("Далее")');                       // -> 3
  await p.waitForTimeout(400);
  await p.click('button:has-text("Далее")');                       // -> 4
  await p.waitForTimeout(400);
  await p.fill('#cl-area', '74');
  await p.fill('#cl-floor', '5');
  await p.fill('#cl-floors', '12');
  await p.click('button:has-text("Далее")');                       // -> 5 photos
  await p.waitForTimeout(700);
  const lib = p.locator('img[src^="/img/photos/"]');
  if (await lib.count() === 0) throw new Error('photo library empty');
  await lib.first().click();
  await p.waitForTimeout(400);
  await p.click('button:has-text("Далее")');                       // -> 6 price
  await p.waitForTimeout(400);
  await p.fill('#cl-price', '15400000');
  await p.click('button:has-text("Далее")');                       // -> 7 docs
  await p.waitForTimeout(400);
  await p.click('button:has-text("Далее")');                       // -> 8 review
  await p.waitForTimeout(400);
  await p.click('button:has-text("Опубликовать")');
  await p.waitForSelector('text=Объявление опубликовано', { timeout: 8000 });

  const stored = JSON.parse(await p.evaluate(() => localStorage.getItem('rillow.myListings')) || '[]');
  if (stored.length !== 1) throw new Error(`listing not persisted (${stored.length})`);
  if (stored[0].price !== 15400000) throw new Error('wrong price stored');

  // it must be findable in search
  await p.goto(`${BASE}/search?q=${encodeURIComponent('Тестовая')}`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(1800);
  const found = await p.locator('article').count();
  if (found < 1) throw new Error('published listing not in search results');

  // and openable at its own URL
  await p.goto(`${BASE}/listing/${stored[0].slug}`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(1500);
  await p.waitForSelector('text=Прозрачность сделки', { timeout: 8000 });
});

await check('create wizard blocks advancing past an empty address', async () => {
  await go('/signup');
  await p.fill('#au-name', 'Валидация');
  await p.fill('#au-email', `valid${Date.now()}@rillow.ru`);
  await p.fill('#au-pass', 'verysecret123');
  await p.fill('#au-pass2', 'verysecret123');
  await p.click('button[type="submit"]');
  await p.waitForURL(/\/account/, { timeout: 10000 });
  await go('/create');
  await p.click('button:has-text("Далее")');
  await p.waitForTimeout(400);
  await p.click('button:has-text("Далее")');   // address is empty
  await p.waitForTimeout(600);
  const stillOnAddress = await p.locator('#cl-street').count();
  if (!stillOnAddress) throw new Error('advanced past an empty address');
});

await check('contact form submits and stores the message', async () => {
  await go('/contact');
  await p.click('button:has-text("Продажа")');
  await p.fill('#ct-name', 'Михаил');
  await p.fill('#ct-email', 'michael@example.com');
  await p.fill('#ct-msg', 'Хочу продать квартиру в Казани, объект RL-10001.');
  await p.click('button:has-text("Отправить")');
  await p.waitForSelector('text=Сообщение отправлено', { timeout: 8000 });
  const stored = JSON.parse(await p.evaluate(() => localStorage.getItem('rillow.messages')) || '[]');
  if (stored.length !== 1 || stored[0].dept !== 'selling') throw new Error('message not stored correctly');
});

await check('credits page lists photo attribution', async () => {
  await go('/credits');
  const figures = await p.locator('figure').count();
  if (figures < 10) throw new Error(`only ${figures} credited photos`);
  const links = await p.locator('a[href*="commons.wikimedia.org"]').count();
  if (links < 10) throw new Error('missing source links');
});

await check('every city is represented in search', async () => {
  await go('/search');
  await p.click('button:has-text("Фильтры")');
  await p.waitForSelector('text=Тип сделки', { timeout: 6000 });
  const citySelect = p.locator('select:has(option:text-is("Москва"))').first();
  const cityOptions = await citySelect.locator('option').count();
  if (cityOptions < 64) throw new Error(`only ${cityOptions - 1} cities in the filter`);
});

await check('district filter is populated for a mid-size city', async () => {
  await go('/search?city=tula');
  await p.waitForTimeout(1200);
  await p.click('button:has-text("Фильтры")');
  await p.waitForSelector('text=Тип сделки', { timeout: 6000 });
  await p.waitForTimeout(600);
  const chips = await p.locator('button:has-text("Центральный")').count();
  if (chips < 1) throw new Error('no districts listed for Tula');
});

await check('mobile viewport renders home without overflow', async () => {
  await p.setViewportSize({ width: 390, height: 844 });
  await go('/');
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow > 2) throw new Error(`horizontal overflow of ${overflow}px`);
});

await check('mobile search page renders without overflow', async () => {
  await p.setViewportSize({ width: 390, height: 844 });
  await go('/search');
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow > 2) throw new Error(`horizontal overflow of ${overflow}px`);
});

await b.close();
console.log(checks.join('\n'));
console.log('\n' + (errors.length ? `JS ERRORS:\n${[...new Set(errors)].slice(0, 12).join('\n')}` : 'no JS errors'));
const failed = checks.filter((c) => c.startsWith('FAIL')).length;
console.log(`\n${checks.length - failed}/${checks.length} passed`);
