// Pure helpers (no dependencies) so they can be unit-tested in isolation.
const CYCLE_MONTHS = { Monthly: 1, Quarterly: 3, Yearly: 12 };

const round2 = (n) => Math.round(n * 100) / 100;

// Cost of one subscription expressed per month, e.g. 120 Yearly -> 10
const monthlyEquivalent = (sub) => sub.cost / CYCLE_MONTHS[sub.billingCycle || 'Monthly'];

const monthlyTotal = (subs) => round2(subs.reduce((sum, s) => sum + monthlyEquivalent(s), 0));

// Every currency the runtime knows (ISO 4217, about 160). Amounts are stored as entered; there is no conversion.
const CURRENCIES = Intl.supportedValuesOf('currency');
const currencyNames = new Intl.DisplayNames('en', { type: 'currency' });
const currencyList = () => CURRENCIES.map((code) => ({ code, name: currencyNames.of(code) }));

const formatMoney = (n, currency = 'EUR') =>
  new Intl.NumberFormat('en-IE', { style: 'currency', currency }).format(n);

// Factor that converts an amount from one currency to another. `rates` maps currency code -> units per base
// currency (any common base works because the base cancels out).
function conversionFactor(from, to, rates) {
  if (from === to) return 1;
  if (!rates[from] || !rates[to]) return null;
  return rates[to] / rates[from];
}

module.exports = { conversionFactor, CYCLE_MONTHS, CURRENCIES, currencyList, round2, monthlyEquivalent, monthlyTotal, formatMoney };
