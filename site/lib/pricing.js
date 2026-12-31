// The only place an order total is worked out. Prices always come from the catalogue, never
// from the visitor's cart, and coupons are checked here, so the saved order matches the cart page.
const catalog = require('./catalog');
const FREE_SHIP = 1999, SHIP_FEE = 150;
// Build-your-own bundle: the discount grows with the number of jars.
const BUNDLE_TIERS = [{ jars: 3, off: 8 }, { jars: 4, off: 10 }, { jars: 6, off: 12 }];
const bundleOff = n => BUNDLE_TIERS.reduce((o, t) => (n >= t.jars ? t.off : o), 0);
const bundlePrice = jars => { const full = jars.reduce((s, j) => s + j.price, 0); return { full, price: Math.round(full * (100 - bundleOff(jars.length)) / 100) }; };

async function findCoupon(code) {
  code = String(code || '').trim().toUpperCase(); if (!code) return null;
  const d = (await catalog.getDiscounts()).find(x => String(x.code).toUpperCase() === code && x.active !== false);
  return d && Number(d.value) > 0 ? { code, type: d.type === 'flat' ? 'flat' : 'percent', value: Number(d.value) } : null;
}
async function total(cart, code) {
  const [products, bundles, coupon] = [await catalog.getProducts(), await catalog.getBundles(), await findCoupon(code)];
  const items = cart.map(i => {
    let price = null;
    if (i.productIds) { const jars = i.productIds.map(id => products.find(p => p.id === id)); if (jars.every(Boolean)) price = bundlePrice(jars).price; }
    else if (i.isBundle) price = (bundles.find(b => b.id === i.bundleId) || {}).price;
    else price = (products.find(p => p.id === i.productId) || {}).price;
    const qty = Math.min(99, Math.max(1, Math.floor(Number(i.qty)) || 1));
    if (!(price > 0)) throw Object.assign(new Error(`${i.name} is no longer available. Please remove it from your cart.`), { shopper: true });
    return { ...i, qty, price };
  });
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = coupon ? Math.min(subtotal, coupon.type === 'flat' ? coupon.value : Math.round(subtotal * coupon.value / 100)) : 0;
  const shipping = subtotal >= FREE_SHIP ? 0 : SHIP_FEE;
  return { items, subtotal, discount, coupon: coupon ? coupon.code : null, shipping, total: subtotal - discount + shipping };
}
module.exports = { BUNDLE_TIERS, bundlePrice, findCoupon, total };
