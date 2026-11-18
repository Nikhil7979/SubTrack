const { HttpError } = require('../middleware/error');

// Daily exchange rates from ExchangeRate-API's open endpoint (no key needed, updated once a day,
// attribution required — see the link in the Settings page). Rates are cached for 12 hours.
const URL_BASE = process.env.EXCHANGE_RATES_URL || 'https://open.er-api.com/v6/latest/EUR';
const CACHE_MS = 12 * 60 * 60 * 1000;

let cache = null; // { rates, asOf, fetchedAt }

async function getRates() {
  if (cache && Date.now() - cache.fetchedAt < CACHE_MS) return cache;
  try {
    const res = await fetch(URL_BASE);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = await res.json();
    if (body.result !== 'success' || !body.rates) throw new Error('unexpected response');
    cache = {
      rates: body.rates,
      asOf: body.time_last_update_unix ? new Date(body.time_last_update_unix * 1000).toISOString() : new Date().toISOString(),
      fetchedAt: Date.now(),
    };
    return cache;
  } catch (err) {
    if (cache) return cache; // an older rate is better than none
    throw new HttpError(503, 'Exchange rates are unavailable right now, so the currency was not changed. Please try again later.');
  }
}

const resetCache = () => { cache = null; };

module.exports = { getRates, resetCache };
