// Blob-backed store for the whole admin: products, bundles, theme, discounts,
// couriers, messages, subscribers, seo. Falls back to seeds until an admin saves.
const { put, list } = require('@vercel/blob');
const seed = require('../data/products');

const TOKEN = process.env.BLOB_READ_WRITE_TOKEN || '';
const enabled = Boolean(TOKEN);

const DEFAULT_THEME = {
  purple: '#5b2a8a',
  orange: '#f57e2a',
  promoText: "Free delivery above Rs. 1,999  |  Pakistan's cleanest peanut butter  |  Use code NUTY10 for 10% off",
  heroTagline: 'Spoonfuls of pure peanut joy',
  announcementOn: true
};
const DEFAULT_SEO = {
  title: 'NUTYBLISS — Pure Peanut Butter',
  description: "Pakistan's cleanest peanut butter — stone-ground, no palm oil, no added sugar.",
  keywords: 'peanut butter, natural peanut butter, pakistan, no palm oil'
};
const DEFAULT_COURIERS = [
  { id: 'tcs', name: 'TCS', fee: 200, active: true },
  { id: 'leopards', name: 'Leopards Courier', fee: 180, active: true },
  { id: 'postex', name: 'PostEx', fee: 150, active: true }
];

async function readJSON(name, fallback) {
  if (!enabled) return fallback;
  try {
    const { blobs } = await list({ prefix: 'catalog/' + name, token: TOKEN });
    const b = blobs.find(x => x.pathname === 'catalog/' + name) || blobs[0];
    if (!b) return fallback;
    const r = await fetch(b.url + '?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return fallback;
    return await r.json();
  } catch (e) {
    console.error('[catalog] read ' + name, e.message);
    return fallback;
  }
}
async function writeJSON(name, data) {
  if (!enabled) throw new Error('Blob storage not configured');
  await put('catalog/' + name, JSON.stringify(data), {
    access: 'public', addRandomSuffix: false, allowOverwrite: true,
    contentType: 'application/json', cacheControlMaxAge: 0, token: TOKEN
  });
  return true;
}

module.exports = {
  enabled, DEFAULT_THEME, DEFAULT_SEO, sizes: seed.sizes,
  getProducts:   () => readJSON('products.json',   seed.products),
  getBundles:    () => readJSON('bundles.json',    seed.bundles),
  getTheme:      () => readJSON('theme.json',       DEFAULT_THEME),
  getSeo:        () => readJSON('seo.json',          DEFAULT_SEO),
  getDiscounts:  () => readJSON('discounts.json',   []),
  getCouriers:   () => readJSON('couriers.json',    DEFAULT_COURIERS),
  getMessages:   () => readJSON('messages.json',    []),
  getSubscribers:() => readJSON('subscribers.json', []),
  setProducts:   (v) => writeJSON('products.json',   v),
  setBundles:    (v) => writeJSON('bundles.json',    v),
  setTheme:      (v) => writeJSON('theme.json',       Object.assign({}, DEFAULT_THEME, v)),
  setSeo:        (v) => writeJSON('seo.json',          Object.assign({}, DEFAULT_SEO, v)),
  setDiscounts:  (v) => writeJSON('discounts.json',   v),
  setCouriers:   (v) => writeJSON('couriers.json',    v),
  setMessages:   (v) => writeJSON('messages.json',    v),
  setSubscribers:(v) => writeJSON('subscribers.json', v)
};
