// Order alerts to the admin app (Web Push). The server's signing keys are made once and kept in
// the database, so there is nothing to configure and nothing secret in this repo.
const webpush = require('web-push');
const db = require('./db');
const SUBJECT = 'https://www.nutybliss.pk';
let keys;

async function vapid() {
  if (keys) return keys;
  const fresh = webpush.generateVAPIDKeys();
  await db.query("INSERT INTO store_data (name, data) VALUES ('push_keys', $1) ON CONFLICT (name) DO NOTHING", [JSON.stringify(fresh)]);
  const [row] = await db.query("SELECT data FROM store_data WHERE name = 'push_keys'"); // whoever got there first wins
  return (keys = row.data);
}
const publicKey = () => vapid().then(k => k.publicKey);
const valid = s => { try { return new URL(s.endpoint).protocol === 'https:' && s.endpoint.length < 1000 && !!s.keys.p256dh && !!s.keys.auth; } catch (_) { return false; } };
const add = (sub, label) => db.query('INSERT INTO push_devices (endpoint, sub, label) VALUES ($1, $2, $3) ON CONFLICT (endpoint) DO UPDATE SET sub = EXCLUDED.sub, label = EXCLUDED.label', [sub.endpoint, JSON.stringify({ endpoint: sub.endpoint, keys: sub.keys }), String(label || '').slice(0, 60)]);
const remove = endpoint => db.query('DELETE FROM push_devices WHERE endpoint = $1', [endpoint]);
const devices = () => db.query('SELECT endpoint, label FROM push_devices ORDER BY created_at');

// Returns how many devices accepted the message. Devices that no longer exist are forgotten.
async function send(message, only) {
  const rows = await db.query('SELECT endpoint, sub FROM push_devices' + (only ? ' WHERE endpoint = $1' : ''), only ? [only] : []);
  if (!rows.length) return 0;
  const k = await vapid(), body = JSON.stringify(message);
  const sent = await Promise.all(rows.map(async r => {
    try { await webpush.sendNotification(r.sub, body, { vapidDetails: { subject: SUBJECT, ...k }, TTL: 86400, urgency: 'high', timeout: 8000 }); return 1; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await remove(r.endpoint); console.error('[push]', e.statusCode || e.message); return 0; }
  }));
  return sent.reduce((a, b) => a + b, 0);
}
// Fire and forget: the customer never waits for it, and it can never break an order.
// No name, phone or address in the alert, because it shows on a locked screen.
function newOrder(o) {
  const items = (o.items || []).map(i => `${i.qty} × ${i.name}${i.size ? ' ' + i.size : ''}`), city = (o.customer || {}).city;
  const job = send({
    title: `New order: Rs. ${Number(o.total || 0).toLocaleString('en-US')}`,
    body: [items.slice(0, 4).join('\n') + (items.length > 4 ? `\nand ${items.length - 4} more` : ''), [city, o.method === 'cod' ? 'Cash on Delivery' : 'Paid by card'].filter(Boolean).join(' · ')].join('\n'),
    tag: 'order-' + o.orderId, url: '/admin.html#order-' + o.orderId
  }).catch(e => console.error('[push] order', o.orderId, e.message));
  if (process.env.VERCEL) { try { require('@vercel/functions').waitUntil(job); } catch (_) {} } // keep the function alive until it is sent
  return job;
}
module.exports = { publicKey, valid, add, remove, devices, send, newOrder };
