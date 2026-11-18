const { monthlyEquivalent, monthlyTotal } = require('../src/utils/money');
const { budgetStatus } = require('../src/utils/budget');
const { daysUntil, isReminderDue, advanceRenewal } = require('../src/utils/renewal');

const day = (s) => new Date(`${s}T12:00:00Z`);

describe('money', () => {
  test('normalises billing cycles to a monthly cost', () => {
    expect(monthlyEquivalent({ cost: 120, billingCycle: 'Yearly' })).toBe(10);
    expect(monthlyEquivalent({ cost: 30, billingCycle: 'Quarterly' })).toBe(10);
    expect(monthlyEquivalent({ cost: 9.99, billingCycle: 'Monthly' })).toBe(9.99);
  });
  test('sums and rounds to cents', () => {
    expect(monthlyTotal([{ cost: 10, billingCycle: 'Monthly' }, { cost: 100, billingCycle: 'Yearly' }])).toBe(18.33);
  });
});

describe('budgetStatus (FR-13: 90 % and 100 %)', () => {
  test('no limit set', () => expect(budgetStatus(50, 0).level).toBe('none'));
  test('below 90 % is ok', () => expect(budgetStatus(89, 100).level).toBe('ok'));
  test('90 % is a warning', () => expect(budgetStatus(90, 100).level).toBe('warning'));
  test('100 % is exceeded', () => expect(budgetStatus(100, 100).level).toBe('exceeded'));
  test('reports the percentage', () => expect(budgetStatus(45, 150).percent).toBe(30));
});

describe('renewal reminders (FR-10, FR-11)', () => {
  const now = day('2026-11-12');
  const sub = (over) => ({ status: 'Active', reminderLeadDays: 3, nextRenewalDate: day('2026-11-15'), ...over });
  test('counts whole days', () => expect(daysUntil(day('2026-11-15'), now)).toBe(3));
  test('due exactly at the lead time', () => expect(isReminderDue(sub(), now)).toBe(true));
  test('due on the renewal day itself', () => expect(isReminderDue(sub({ nextRenewalDate: day('2026-11-12') }), now)).toBe(true));
  test('not due before the lead time', () => expect(isReminderDue(sub({ nextRenewalDate: day('2026-11-16') }), now)).toBe(false));
  test('not due after the renewal date', () => expect(isReminderDue(sub({ nextRenewalDate: day('2026-11-11') }), now)).toBe(false));
  test('paused or cancelled never remind', () => {
    expect(isReminderDue(sub({ status: 'Paused' }), now)).toBe(false);
    expect(isReminderDue(sub({ status: 'Cancelled' }), now)).toBe(false);
  });
});

describe('advanceRenewal', () => {
  const now = day('2026-11-12');
  test('moves a passed monthly date into the future', () => {
    expect(advanceRenewal(day('2026-09-05'), 'Monthly', now).toISOString().slice(0, 10)).toBe('2026-12-05');
  });
  test('keeps a future date unchanged', () => {
    expect(advanceRenewal(day('2026-11-20'), 'Monthly', now).toISOString().slice(0, 10)).toBe('2026-11-20');
  });
  test('yearly cycle', () => {
    expect(advanceRenewal(day('2025-03-01'), 'Yearly', now).toISOString().slice(0, 10)).toBe('2027-03-01');
  });
  test('month-end does not drift (31 Jan -> 28 Feb -> 31 Mar)', () => {
    expect(advanceRenewal(day('2026-01-31'), 'Monthly', day('2026-02-10')).toISOString().slice(0, 10)).toBe('2026-02-28');
    expect(advanceRenewal(day('2026-01-31'), 'Monthly', day('2026-03-01')).toISOString().slice(0, 10)).toBe('2026-03-31');
  });
});

describe('formatMoney', () => {
  const { formatMoney, CURRENCIES } = require('../src/utils/money');
  test('formats in the chosen currency', () => {
    expect(formatMoney(13.99, 'EUR')).toBe('€13.99');
    expect(formatMoney(13.99, 'USD')).toMatch(/13\.99/);
    expect(formatMoney(1500, 'JPY')).toMatch(/1,500/);
  });
  test('offers the supported currencies', () => expect(CURRENCIES.includes('INR')).toBe(true));
});

describe('conversionFactor', () => {
  const { conversionFactor } = require('../src/utils/money');
  const rates = { EUR: 1, USD: 1.25, INR: 100 };
  test('same currency is 1', () => expect(conversionFactor('EUR', 'EUR', rates)).toBe(1));
  test('from the base currency', () => expect(conversionFactor('EUR', 'INR', rates)).toBe(100));
  test('between two other currencies', () => expect(conversionFactor('USD', 'INR', rates)).toBe(80));
  test('unknown currency gives null', () => expect(conversionFactor('EUR', 'XYZ', rates)).toBe(null));
});
