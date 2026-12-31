// Blob-backed store for the whole admin: products, bundles, theme, discounts,
// couriers, messages, subscribers, seo. Falls back to seeds until an admin saves.
const { put } = require('@vercel/blob');
const seed = require('../data/products');

const TOKEN = process.env.BLOB_READ_WRITE_TOKEN || '';
const enabled = Boolean(TOKEN);

const DEFAULT_THEME = {
  purple: '#4d1590',
  orange: '#f2600f',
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

// Reads go straight to the file's public URL (list() is a billable "advanced operation" and
// used to run on every page view) and are kept in memory for a minute.
const BASE = enabled ? `https://${(TOKEN.split('_')[3] || '').toLowerCase()}.public.blob.vercel-storage.com/catalog/` : '';
const TTL = 60 * 1000;
const cache = new Map();   // name -> { at, data }
const unread = new Set();  // files whose last read failed: never overwrite those
async function readJSON(name, fallback) {
  if (!enabled) return fallback;
  const hit = cache.get(name);
  if (hit && Date.now() - hit.at < TTL) return structuredClone(hit.data);
  let data = fallback;
  try {
    const r = await fetch(BASE + name + '?t=' + Date.now(), { cache: 'no-store' });
    if (r.ok) data = await r.json();
    else if (r.status !== 404) throw new Error('HTTP ' + r.status);
    unread.delete(name);
  } catch (e) {
    console.error('[catalog] read ' + name, e.message);
    unread.add(name);
    if (hit) data = hit.data;
  }
  cache.set(name, { at: Date.now(), data });
  return structuredClone(data);
}
async function writeJSON(name, data) {
  if (!enabled) throw new Error('Blob storage not configured');
  if (unread.has(name)) throw new Error('Storage is unavailable, so nothing was changed. Please try again later.');
  await put('catalog/' + name, JSON.stringify(data), {
    access: 'public', addRandomSuffix: false, allowOverwrite: true,
    contentType: 'application/json', cacheControlMaxAge: 0, token: TOKEN
  });
  cache.set(name, { at: Date.now(), data: structuredClone(data) });
  return true;
}
// Call before a read that will be edited and saved back.
const fresh = () => cache.clear();

module.exports = {
  enabled, fresh, DEFAULT_THEME, DEFAULT_SEO, sizes: seed.sizes,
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
