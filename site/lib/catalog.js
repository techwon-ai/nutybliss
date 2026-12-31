// Everything edited in the admin: products, bundles, theme, discounts, couriers, messages,
// subscribers, seo. Stored in the store_data table; falls back to the seeds until something is saved.
const db = require('./db');
const seed = require('../data/products');
const enabled = db.enabled;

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
const DEFAULT_DISCOUNTS = [
  { code: 'NUTY10', type: 'percent', value: 10, active: true },
  { code: 'PAKISTAN10', type: 'percent', value: 10, active: true },
  { code: 'WELCOME15', type: 'percent', value: 15, active: true },
  { code: 'BLISS20', type: 'percent', value: 20, active: true }
];
const DEFAULT_COURIERS = [
  { id: 'tcs', name: 'TCS', fee: 200, active: true },
  { id: 'leopards', name: 'Leopards Courier', fee: 180, active: true },
  { id: 'postex', name: 'PostEx', fee: 150, active: true }
];

// Reads are kept in memory for a minute, so page views barely touch the database.
const TTL = 60 * 1000;
const cache = new Map();   // name -> { at, data }
const unread = new Set();  // names whose last read failed: never overwrite those
async function read(name, fallback) {
  if (!enabled) return fallback;
  const hit = cache.get(name);
  if (hit && Date.now() - hit.at < TTL) return structuredClone(hit.data);
  let data = fallback;
  try {
    const [row] = await db.query('SELECT data FROM store_data WHERE name = $1', [name]);
    if (row) data = row.data;
    unread.delete(name);
  } catch (e) {
    console.error('[catalog] read ' + name, e.message);
    unread.add(name);
    if (hit) data = hit.data;
  }
  cache.set(name, { at: Date.now(), data });
  return structuredClone(data);
}
async function write(name, data) {
  if (!enabled) throw new Error('No database is connected, so nothing was saved.');
  if (unread.has(name)) throw new Error('The database is unavailable, so nothing was changed. Please try again later.');
  await db.query('INSERT INTO store_data (name, data) VALUES ($1, $2) ON CONFLICT (name) DO UPDATE SET data = EXCLUDED.data, updated_at = now()', [name, JSON.stringify(data)]);
  cache.set(name, { at: Date.now(), data: structuredClone(data) });
  return true;
}
// Adds to the front of a list in one step, so two visitors at once can't overwrite each other.
async function prepend(name, item) {
  await db.query('INSERT INTO store_data (name, data) VALUES ($1, $2) ON CONFLICT (name) DO UPDATE SET data = EXCLUDED.data || store_data.data, updated_at = now()', [name, JSON.stringify([item])]);
  cache.delete(name);
}
// Call before a read that will be edited and saved back.
const fresh = () => cache.clear();

module.exports = {
  enabled, fresh, DEFAULT_THEME, DEFAULT_SEO, sizes: seed.sizes,
  getProducts:   () => read('products',   seed.products),
  getBundles:    () => read('bundles',    seed.bundles),
  getTheme:      () => read('theme',       DEFAULT_THEME),
  getSeo:        () => read('seo',          DEFAULT_SEO),
  getDiscounts:  () => read('discounts',   DEFAULT_DISCOUNTS),
  getCouriers:   () => read('couriers',    DEFAULT_COURIERS),
  getMessages:   () => read('messages',    []),
  getSubscribers:() => read('subscribers', []),
  setProducts:   (v) => write('products',   v),
  setBundles:    (v) => write('bundles',    v),
  setTheme:      (v) => write('theme',       Object.assign({}, DEFAULT_THEME, v)),
  setSeo:        (v) => write('seo',          Object.assign({}, DEFAULT_SEO, v)),
  setDiscounts:  (v) => write('discounts',   v),
  setCouriers:   (v) => write('couriers',    v),
  setMessages:   (v) => write('messages',    v),
  setSubscribers:(v) => write('subscribers', v),
  addMessage:    (m) => prepend('messages', m),
  addSubscriber: (s) => prepend('subscribers', s)
};
