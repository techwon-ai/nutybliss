const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { reviews } = require('../data/reviews');
const { faqs } = require('../data/faq');
const orderStore = require('../lib/orders');
const catalog = require('../lib/catalog');

// ─── admin auth guard ─────────────────────────────────────────────────────────
function admin(req, res, next) {
  const pass = req.get('x-admin-key') || req.query.key || '';
  const expected = process.env.ADMIN_PASSWORD || '';
  if (!expected || pass !== expected) return res.status(401).json({ success: false, message: 'Unauthorized' });
  catalog.fresh(); // admins always work on the latest saved data
  next();
}
const genId = (slug) => (slug || 'item') + '-' + uuidv4().slice(0, 6);
// wrap async handlers so a storage/network error returns 500 instead of crashing the server
const safe = (fn) => (req, res) => Promise.resolve(fn(req, res)).catch((e) => {
  console.error('[api]', req.method, req.path, e.message);
  if (!res.headersSent) res.status(500).json({ success: false, message: 'Server error: ' + e.message });
});

// ─── PRODUCTS (public, from catalog) ──────────────────────────────────────────
router.get('/products', async (req, res) => {
  let result = await catalog.getProducts();
  if (req.query.flavor) result = result.filter(p => p.slug === req.query.flavor);
  if (req.query.size)   result = result.filter(p => p.size === req.query.size);
  if (req.query.popular) result = result.filter(p => p.popular);
  res.json({ success: true, data: result });
});
router.get('/products/hot', async (req, res) => {
  const products = await catalog.getProducts();
  const hot = products.filter(p => p.popular || p.badge === 'BESTSELLER' || p.badge === 'GYM FAV');
  res.json({ success: true, data: hot.slice(0, 6) });
});
router.get('/products/flavors', async (req, res) => {
  const products = await catalog.getProducts();
  const seen = new Set();
  const flavors = products.reduce((acc, p) => {
    if (!seen.has(p.slug)) { seen.add(p.slug); acc.push({ slug: p.slug, flavor: p.flavor, name: p.name }); }
    return acc;
  }, []);
  res.json({ success: true, data: flavors });
});
router.get('/products/:id', async (req, res) => {
  const products = await catalog.getProducts();
  const product = products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  const variants = products.filter(p => p.slug === product.slug);
  res.json({ success: true, data: product, variants });
});

// ─── BUNDLES / THEME / SEO (public) ───────────────────────────────────────────
router.get('/bundles', async (_req, res) => res.json({ success: true, data: await catalog.getBundles() }));
router.get('/theme',   async (_req, res) => res.json({ success: true, data: await catalog.getTheme() }));
router.get('/seo',     async (_req, res) => res.json({ success: true, data: await catalog.getSeo() }));

// ─── CART ─────────────────────────────────────────────────────────────────────
function getCart(req) { if (!req.session.cart) req.session.cart = []; return req.session.cart; }
const cartTotals = (cart) => ({ total: cart.reduce((s, i) => s + i.price * i.qty, 0), count: cart.reduce((s, i) => s + i.qty, 0) });

router.get('/cart', (req, res) => { const cart = getCart(req); res.json({ success: true, data: cart, ...cartTotals(cart) }); });

router.post('/cart', async (req, res) => {
  const { productId, qty = 1 } = req.body;
  const products = await catalog.getProducts();
  const product = products.find(p => p.id === productId);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  const cart = getCart(req);
  const existing = cart.find(i => i.productId === productId);
  if (existing) existing.qty += Number(qty);
  else cart.push({ cartItemId: uuidv4(), productId, name: product.name, size: product.size, price: product.price, originalPrice: product.original, flavor: product.flavor, qty: Number(qty) });
  res.json({ success: true, data: cart, ...cartTotals(cart) });
});

router.post('/cart/bundle', async (req, res) => {
  const { bundleId, qty = 1 } = req.body;
  const bundles = await catalog.getBundles();
  const bundle = bundles.find(b => b.id === bundleId);
  if (!bundle) return res.status(404).json({ success: false, message: 'Bundle not found' });
  const cart = getCart(req);
  const existing = cart.find(i => i.bundleId === bundleId);
  if (existing) existing.qty += Number(qty);
  else cart.push({ cartItemId: uuidv4(), bundleId, isBundle: true, name: bundle.name, size: (bundle.jars || (bundle.items || []).length) + ' jars', price: bundle.price, originalPrice: bundle.original, flavor: (bundle.itemFlavors || ['classic'])[0], items: bundle.items, qty: Number(qty) });
  res.json({ success: true, data: cart, ...cartTotals(cart) });
});

// Build-your-own bundle: any 3 to 12 jars; the discount grows with the number of jars.
const BUNDLE_TIERS = [{ jars: 3, off: 8 }, { jars: 4, off: 10 }, { jars: 6, off: 12 }];
const bundleOff = n => BUNDLE_TIERS.reduce((o, t) => (n >= t.jars ? t.off : o), 0);
router.get('/bundle-tiers', (_req, res) => res.json({ success: true, data: BUNDLE_TIERS }));
router.post('/cart/custom-bundle', async (req, res) => {
  const ids = Array.isArray(req.body.productIds) ? req.body.productIds : [];
  if (ids.length < 3 || ids.length > 12) return res.status(400).json({ success: false, message: 'Pick between 3 and 12 jars.' });
  const products = await catalog.getProducts();
  const jars = ids.map(id => products.find(p => p.id === id));
  if (jars.some(j => !j || j.inStock === false)) return res.status(400).json({ success: false, message: 'One of those jars is not available.' });
  const full = jars.reduce((s, j) => s + j.price, 0);
  const price = Math.round(full * (100 - bundleOff(ids.length)) / 100);
  const cart = getCart(req);
  cart.push({ cartItemId: uuidv4(), bundleId: 'custom-' + uuidv4().slice(0, 8), isBundle: true, name: 'My own bundle', size: ids.length + ' jars', price, originalPrice: full, flavor: jars[0].flavor, items: jars.map(j => j.name + ' ' + j.size), qty: 1 });
  res.json({ success: true, data: cart, ...cartTotals(cart) });
});

router.put('/cart/:cartItemId', (req, res) => {
  const cart = getCart(req);
  const item = cart.find(i => i.cartItemId === req.params.cartItemId);
  if (!item) return res.status(404).json({ success: false, message: 'Cart item not found' });
  const qty = Number(req.body.qty);
  if (qty <= 0) cart.splice(cart.indexOf(item), 1); else item.qty = qty;
  res.json({ success: true, data: cart, ...cartTotals(cart) });
});
router.delete('/cart/:cartItemId', (req, res) => {
  const cart = getCart(req);
  const idx = cart.findIndex(i => i.cartItemId === req.params.cartItemId);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Cart item not found' });
  cart.splice(idx, 1);
  res.json({ success: true, data: cart, ...cartTotals(cart) });
});
router.delete('/cart', (req, res) => { req.session.cart = []; res.json({ success: true, data: [], total: 0, count: 0 }); });

// ─── ORDERS ───────────────────────────────────────────────────────────────────
router.post('/orders', async (req, res) => {
  const cart = getCart(req);
  if (!cart.length) return res.status(400).json({ success: false, message: 'Cart is empty' });
  const { name, email, phone, address, pincode, city, state } = req.body;
  if (!name || !email || !phone || !address || !pincode || !city || !state) return res.status(400).json({ success: false, message: 'All fields are required' });
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const shipping = total >= 1999 ? 0 : 150;
  const order = { orderId: 'NB' + Date.now(), items: [...cart], subtotal: total, shipping, total: total + shipping, customer: { name, email, phone, address, pincode, city, state }, status: 'confirmed', method: 'cod', placedAt: new Date().toISOString() };
  // Only confirm an order that is actually stored. The cart is kept so the customer can retry.
  let saved = false;
  try { saved = await orderStore.saveOrder(order); } catch (e) { console.error('[orders] save failed', e.message); }
  if (!saved && process.env.VERCEL) return res.status(503).json({ success: false, message: "We couldn't save your order just now, so nothing has been placed. Your cart is safe. Please try again in a few minutes." });
  req.session.cart = [];
  res.json({ success: true, data: order, message: 'Order placed successfully!' });
});

// ─── REVIEWS / FAQ ────────────────────────────────────────────────────────────
router.get('/reviews', (_req, res) => res.json({ success: true, data: reviews, count: reviews.length }));
router.post('/reviews', (req, res) => {
  const { name, role, stars, text, product } = req.body;
  if (!name || !stars || !text) return res.status(400).json({ success: false, message: 'Name, rating and review text are required' });
  const initials = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const colors = ['#5b2a8a', '#f57e2a', '#2f7a3a', '#d83a26', '#e8b62a'];
  const nr = { id: 'r' + uuidv4().slice(0, 8), stars: Math.min(5, Math.max(1, Number(stars))), name, role: role || 'Verified Buyer', avatar: initials, avatarColor: colors[Math.floor(Math.random() * colors.length)], text, product: product || 'Classic Smooth', date: new Date().toISOString().split('T')[0], verified: false };
  reviews.push(nr);
  res.json({ success: true, data: nr, message: 'Review submitted! It will appear after moderation.' });
});
router.get('/faq', (_req, res) => res.json({ success: true, data: faqs }));

// ─── NEWSLETTER / CONTACT (persisted to catalog store) ────────────────────────
router.post('/newsletter', async (req, res) => {
  const { email } = req.body;
  if (!email || !email.includes('@')) return res.status(400).json({ success: false, message: 'Valid email required' });
  try {
    catalog.fresh();
    const subs = await catalog.getSubscribers();
    if (!subs.find(s => s.email === email)) { subs.unshift({ email, date: new Date().toISOString() }); await catalog.setSubscribers(subs); }
  } catch (e) { console.error('[newsletter] save failed', e.message); return res.status(503).json({ success: false, message: "That didn't save. Please try again in a few minutes." }); }
  res.json({ success: true, message: "You're on the list." });
});
router.post('/contact', async (req, res) => {
  const { name, email, phone, city, subject, message } = req.body;
  if (!name || !email || !message) return res.status(400).json({ success: false, message: 'Name, email and message are required' });
  try {
    catalog.fresh();
    const msgs = await catalog.getMessages();
    msgs.unshift({ id: uuidv4().slice(0, 8), name, email, phone: phone || '', city: city || '', subject: subject || '', message, date: new Date().toISOString(), read: false });
    await catalog.setMessages(msgs);
  } catch (e) { console.error('[contact] save failed', e.message); return res.status(503).json({ success: false, message: "Your message didn't send. Please try again in a few minutes." }); }
  res.json({ success: true, message: "Got it! We'll get back to you within 24 hours." });
});

// ══════════════════════ ADMIN API (password-protected) ════════════════════════
router.get('/admin/orders', admin, safe(async (_req, res) => {
  const list = await orderStore.listOrders(500);
  res.json({ success: true, count: list.length, data: list, storage: orderStore.enabled ? 'supabase' : 'none' });
}));

// one call that powers the whole admin panel
router.get('/admin/data', admin, safe(async (_req, res) => {
  const [products, bundles, theme, seo, discounts, couriers, messages, subscribers, orders] = await Promise.all([
    catalog.getProducts(), catalog.getBundles(), catalog.getTheme(), catalog.getSeo(),
    catalog.getDiscounts(), catalog.getCouriers(), catalog.getMessages(), catalog.getSubscribers(),
    orderStore.listOrders(500)
  ]);
  res.json({ success: true, storageBlob: catalog.enabled, storageDb: orderStore.enabled,
    data: { products, bundles, theme, seo, discounts, couriers, messages, subscribers, orders, reviews } });
}));

// PRODUCTS crud
router.post('/admin/products', admin, safe(async (req, res) => {
  const products = await catalog.getProducts();
  const p = req.body || {};
  p.id = p.id || genId(p.slug || p.flavor);
  if (p.inStock === undefined) p.inStock = true;
  products.push(p); await catalog.setProducts(products);
  res.json({ success: true, data: p });
}));
router.put('/admin/products/:id', admin, safe(async (req, res) => {
  const products = await catalog.getProducts();
  const i = products.findIndex(x => x.id === req.params.id);
  if (i === -1) return res.status(404).json({ success: false, message: 'Not found' });
  products[i] = Object.assign({}, products[i], req.body, { id: req.params.id });
  await catalog.setProducts(products);
  res.json({ success: true, data: products[i] });
}));
router.delete('/admin/products/:id', admin, safe(async (req, res) => {
  let products = await catalog.getProducts();
  products = products.filter(x => x.id !== req.params.id);
  await catalog.setProducts(products);
  res.json({ success: true });
}));

// BUNDLES crud
router.post('/admin/bundles', admin, safe(async (req, res) => {
  const bundles = await catalog.getBundles();
  const b = req.body || {}; b.id = b.id || genId('bundle');
  bundles.push(b); await catalog.setBundles(bundles);
  res.json({ success: true, data: b });
}));
router.put('/admin/bundles/:id', admin, safe(async (req, res) => {
  const bundles = await catalog.getBundles();
  const i = bundles.findIndex(x => x.id === req.params.id);
  if (i === -1) return res.status(404).json({ success: false, message: 'Not found' });
  bundles[i] = Object.assign({}, bundles[i], req.body, { id: req.params.id });
  await catalog.setBundles(bundles);
  res.json({ success: true, data: bundles[i] });
}));
router.delete('/admin/bundles/:id', admin, safe(async (req, res) => {
  let bundles = await catalog.getBundles();
  bundles = bundles.filter(x => x.id !== req.params.id);
  await catalog.setBundles(bundles);
  res.json({ success: true });
}));

// THEME / SEO
router.put('/admin/theme', admin, safe(async (req, res) => { await catalog.setTheme(req.body || {}); res.json({ success: true, data: await catalog.getTheme() }); }));
router.put('/admin/seo',   admin, safe(async (req, res) => { await catalog.setSeo(req.body || {});   res.json({ success: true, data: await catalog.getSeo() }); }));

// DISCOUNTS / COURIERS (array replace)
router.put('/admin/discounts', admin, safe(async (req, res) => { await catalog.setDiscounts(req.body || []); res.json({ success: true, data: await catalog.getDiscounts() }); }));
router.put('/admin/couriers', admin, safe(async (req, res) => { await catalog.setCouriers(req.body || []); res.json({ success: true, data: await catalog.getCouriers() }); }));

// MESSAGES / SUBSCRIBERS (list via /admin/data; delete here)
router.delete('/admin/messages/:id', admin, safe(async (req, res) => { let m = await catalog.getMessages(); m = m.filter(x => x.id !== req.params.id); await catalog.setMessages(m); res.json({ success: true }); }));
router.delete('/admin/subscribers/:email', admin, safe(async (req, res) => { let s = await catalog.getSubscribers(); s = s.filter(x => x.email !== decodeURIComponent(req.params.email)); await catalog.setSubscribers(s); res.json({ success: true }); }));

module.exports = router;
