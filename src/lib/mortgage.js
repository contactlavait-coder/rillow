/**
 * Annuity mortgage maths. Everything here is a plain function so the numbers
 * can be unit-checked without React in the way.
 */

/** Standard annuity payment. rateAnnual is a percentage, e.g. 17.5 */
export function monthlyPayment(principal, rateAnnual, years) {
  const n = Math.round(years * 12);
  if (!principal || principal <= 0 || n <= 0) return 0;
  const i = rateAnnual / 100 / 12;
  if (i === 0) return principal / n;
  const k = (i * Math.pow(1 + i, n)) / (Math.pow(1 + i, n) - 1);
  return principal * k;
}

export function summarise({ price, down, rateAnnual, years }) {
  const principal = Math.max(0, price - down);
  const n = Math.round(years * 12);
  const pay = monthlyPayment(principal, rateAnnual, years);
  const total = pay * n;
  return {
    principal,
    monthly: pay,
    total,
    overpay: Math.max(0, total - principal),
    // Banks in Russia commonly size a mortgage so the payment stays near 40% of income.
    recommendedIncome: pay / 0.4,
    downPct: price > 0 ? (down / price) * 100 : 0,
  };
}

/** Yearly amortisation rows for the schedule table. */
export function schedule({ price, down, rateAnnual, years }) {
  const principal = Math.max(0, price - down);
  const n = Math.round(years * 12);
  const i = rateAnnual / 100 / 12;
  const pay = monthlyPayment(principal, rateAnnual, years);
  let balance = principal;
  const rows = [];
  for (let y = 1; y <= years; y++) {
    let paidPrincipal = 0;
    let paidInterest = 0;
    for (let m = 0; m < 12; m++) {
      if ((y - 1) * 12 + m >= n) break;
      const interest = balance * i;
      const toPrincipal = Math.min(balance, pay - interest);
      paidInterest += interest;
      paidPrincipal += toPrincipal;
      balance = Math.max(0, balance - toPrincipal);
    }
    rows.push({ year: y, principal: paidPrincipal, interest: paidInterest, balance });
    if (balance <= 0) break;
  }
  return rows;
}

/** Reverse: what price can this income carry? */
export function affordability({ income, obligations, down, rateAnnual, years, ratio = 0.4 }) {
  const capacity = Math.max(0, income * ratio - obligations);
  const n = Math.round(years * 12);
  const i = rateAnnual / 100 / 12;
  if (capacity <= 0 || n <= 0) return { monthly: 0, loan: 0, price: down || 0 };
  const loan = i === 0 ? capacity * n : (capacity * (Math.pow(1 + i, n) - 1)) / (i * Math.pow(1 + i, n));
  return { monthly: capacity, loan, price: loan + (down || 0) };
}

/**
 * Illustrative programme list. These are demo figures for the calculator, not
 * an offer — the UI states that next to the table.
 */
export const PROGRAMS = [
  { id: 'base', ru: 'Базовая программа', en: 'Standard programme', rate: 17.9, downMin: 20, maxAmount: 60_000_000,
    noteRu: 'Вторичный рынок и новостройки', noteEn: 'Resale and new developments' },
  { id: 'family', ru: 'Семейная ипотека', en: 'Family mortgage', rate: 6.0, downMin: 20, maxAmount: 12_000_000,
    noteRu: 'Для семей с детьми, лимит выше в Москве и Санкт-Петербурге', noteEn: 'Families with children; higher cap in Moscow and Saint Petersburg' },
  { id: 'it', ru: 'IT-ипотека', en: 'IT mortgage', rate: 6.0, downMin: 20, maxAmount: 9_000_000,
    noteRu: 'Сотрудники аккредитованных IT-компаний', noteEn: 'Employees of accredited IT companies' },
  { id: 'newbuild', ru: 'Новостройка от партнёра', en: 'Developer partnership', rate: 12.4, downMin: 15, maxAmount: 30_000_000,
    noteRu: 'Субсидированная ставка на первые годы', noteEn: 'Subsidised rate for the first years' },
  { id: 'rural', ru: 'Загородный дом', en: 'Country house', rate: 15.5, downMin: 25, maxAmount: 20_000_000,
    noteRu: 'Индивидуальные дома и таунхаусы', noteEn: 'Detached houses and townhouses' },
];
