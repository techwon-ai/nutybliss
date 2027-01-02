const db = require('./db');
const COLS = ['order_id', 'status', 'method', 'name', 'email', 'phone', 'address', 'city', 'state', 'pincode', 'items', 'subtotal', 'discount', 'coupon', 'shipping', 'total', 'tracker'];
const SAVE = `INSERT INTO orders (${COLS}) VALUES (${COLS.map((_, i) => '$' + (i + 1))})
  ON CONFLICT (order_id) DO UPDATE SET status = EXCLUDED.status, tracker = COALESCE(EXCLUDED.tracker, orders.tracker)`;

// true only when the order is really stored
async function saveOrder(o) {
  const c = o.customer || {};
  try {
    await db.query(SAVE, [o.orderId, o.status || 'pending', o.method || 'cod', c.name, c.email, c.phone, c.address, c.city, c.state, c.pincode, JSON.stringify(o.items || []), o.subtotal || 0, o.discount || 0, o.coupon || null, o.shipping || 0, o.total || 0, o.tracker || null]);
    return true;
  } catch (e) { console.error('[orders] save', o.orderId, e.message); return false; }
}
async function getOrder(id) {
  try {
    const [r] = await db.query('SELECT * FROM orders WHERE order_id = $1', [id]); if (!r) return null;
    const { name, email, phone, address, city, state, pincode } = r;
    return { orderId: r.order_id, status: r.status, method: r.method, tracker: r.tracker, items: r.items, subtotal: r.subtotal, discount: r.discount, coupon: r.coupon, shipping: r.shipping, total: r.total, createdAt: r.created_at, customer: { name, email, phone, address, city, state, pincode } };
  } catch (e) { console.error('[orders] get', e.message); return null; }
}
const listOrders = (limit = 200) => db.query('SELECT * FROM orders ORDER BY created_at DESC LIMIT $1', [limit]).catch(e => { console.error('[orders] list', e.message); return []; });
const removeOrder = async id => (await db.query('DELETE FROM orders WHERE order_id = $1 RETURNING order_id', [id])).length > 0;
module.exports = { removeOrder, enabled: db.enabled, healthy: db.healthy, saveOrder, getOrder, listOrders };
