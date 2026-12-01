const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { products, categories } = require('../data/products');
const { faqs } = require('../data/faq');

// In-memory stores. They reset on restart — wire these to email or a database before launch.
const quoteRequests = [];
const subscribers = new Set();

const clean = (v, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isPhone = v => /^[+\d][\d\s-]{6,18}$/.test(v);

// ── Catalogue ────────────────────────────────────────────────────────────────
router.get('/categories', (req, res) => res.json({ success: true, data: categories }));

router.get('/products', (req, res) => {
  let data = products;
  if (req.query.category) data = data.filter(p => p.category === req.query.category);
  res.json({ success: true, data });
});

router.get('/products/:id', (req, res) => {
  const product = products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  const related = products.filter(p => p.category === product.category && p.id !== product.id).slice(0, 3);
  res.json({ success: true, data: product, related });
});

router.get('/faq', (req, res) => res.json({ success: true, data: faqs }));

// ── Quote basket (session) ───────────────────────────────────────────────────
function basket(req) {
  if (!req.session.basket) req.session.basket = [];
  return req.session.basket;
}
function summary(items) {
  const lines = items
    .map(i => ({ ...i, product: products.find(p => p.id === i.productId) }))
    .filter(i => i.product);
  const subtotal = lines.reduce((s, i) => s + i.product.price * i.qty, 0);
  const count = lines.reduce((s, i) => s + i.qty, 0);
  return { success: true, items: lines, subtotal, count };
}

router.get('/basket', (req, res) => res.json(summary(basket(req))));

router.post('/basket', (req, res) => {
  const { productId } = req.body;
  const qty = Math.max(1, Math.min(99, parseInt(req.body.qty, 10) || 1));
  if (!products.some(p => p.id === productId)) {
    return res.status(400).json({ success: false, message: 'Unknown product' });
  }
  const items = basket(req);
  const existing = items.find(i => i.productId === productId);
  if (existing) existing.qty = Math.min(99, existing.qty + qty);
  else items.push({ productId, qty });
  res.json(summary(items));
});

router.put('/basket/:productId', (req, res) => {
  const items = basket(req);
  const item = items.find(i => i.productId === req.params.productId);
  if (!item) return res.status(404).json({ success: false, message: 'Not in basket' });
  const qty = parseInt(req.body.qty, 10);
  if (!qty || qty < 1) items.splice(items.indexOf(item), 1);
  else item.qty = Math.min(99, qty);
  res.json(summary(items));
});

router.delete('/basket/:productId', (req, res) => {
  req.session.basket = basket(req).filter(i => i.productId !== req.params.productId);
  res.json(summary(req.session.basket));
});

// ── Quote / site-survey request ──────────────────────────────────────────────
router.post('/quote', (req, res) => {
  const name = clean(req.body.name, 100);
  const phone = clean(req.body.phone, 20);
  const email = clean(req.body.email, 120);
  const city = clean(req.body.city, 60);
  const property = clean(req.body.property, 40);
  const cameras = clean(req.body.cameras, 20);
  const service = clean(req.body.service, 40);
  const message = clean(req.body.message, 2000);

  const errors = {};
  if (name.length < 2) errors.name = 'Please enter your name.';
  if (!isPhone(phone)) errors.phone = 'Please enter a valid phone number.';
  if (email && !isEmail(email)) errors.email = 'That email address does not look right.';
  if (!city) errors.city = 'Which city is the property in?';
  if (Object.keys(errors).length) return res.status(400).json({ success: false, errors });

  const items = summary(basket(req)).items.map(i => ({ id: i.product.id, name: i.product.name, qty: i.qty }));
  const ref = 'IC-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  quoteRequests.push({ ref, name, phone, email, city, property, cameras, service, message, items, at: new Date().toISOString() });
  console.log(`[quote] ${ref} — ${name}, ${city}, ${service || 'general'}, ${items.length} basket line(s)`);
  req.session.basket = [];
  res.json({ success: true, ref });
});

router.post('/subscribe', (req, res) => {
  const email = clean(req.body.email, 120).toLowerCase();
  if (!isEmail(email)) return res.status(400).json({ success: false, message: 'Please enter a valid email.' });
  subscribers.add(email);
  res.json({ success: true });
});

module.exports = router;
