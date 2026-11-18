// Amounts are shown in the currency chosen in Settings (display only, no conversion)
export const money = (n, currency = 'EUR') => new Intl.NumberFormat('en-IE', { style: 'currency', currency }).format(Number(n || 0));
export const shortDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
export const daysFromNow = (d) => {
  const day = (x) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
  return Math.round((day(new Date(d)) - day(new Date())) / 86400000);
};
export const inWords = (n) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : n < 0 ? `${-n} days ago` : `in ${n} days`);
