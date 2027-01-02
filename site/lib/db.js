// One Postgres database for the whole store: orders, plus everything edited in the admin.
// The connection string comes from Vercel when a database is connected to the project.
// Tables are created on first use, so a brand-new database needs no setup.
const { Pool } = require('pg');
const env = process.env;
const prefixed = Object.keys(env).find(k => /_(DATABASE|POSTGRES)_URL$/.test(k) && /^postgres/.test(env[k])); // Vercel lets you choose a prefix
const URL = env.DATABASE_URL || env.POSTGRES_URL || env[prefixed] || '';
const enabled = /^postgres/.test(URL);

let pool, ready;
function connect() {
  if (pool) return pool;
  pool = new Pool({ connectionString: URL, max: 5, connectionTimeoutMillis: 8000, idleTimeoutMillis: 10000 });
  pool.on('error', e => console.error('[db] idle connection', e.message));
  if (env.VERCEL) { try { require('@vercel/functions').attachDatabasePool(pool); } catch (_) {} }
  return pool;
}
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS orders (
    order_id text PRIMARY KEY, status text NOT NULL DEFAULT 'pending', method text NOT NULL DEFAULT 'cod',
    name text, email text, phone text, address text, city text, state text, pincode text,
    items jsonb NOT NULL DEFAULT '[]', subtotal integer NOT NULL DEFAULT 0, discount integer NOT NULL DEFAULT 0, coupon text,
    shipping integer NOT NULL DEFAULT 0, total integer NOT NULL DEFAULT 0, tracker text, created_at timestamptz NOT NULL DEFAULT now());
  CREATE INDEX IF NOT EXISTS orders_created_at ON orders (created_at DESC);
  CREATE TABLE IF NOT EXISTS push_devices (endpoint text PRIMARY KEY, sub jsonb NOT NULL, label text, created_at timestamptz NOT NULL DEFAULT now());
  CREATE TABLE IF NOT EXISTS store_data (name text PRIMARY KEY, data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());`;
async function query(text, params) {
  if (!enabled) throw new Error('No database is connected');
  if (!ready) ready = connect().query(SCHEMA).catch(e => { if (e.code !== '23505') { ready = null; throw e; } }); // 23505: another instance created it at the same moment
  await ready;
  return (await pool.query(text, params)).rows;
}
const healthy = () => query('SELECT 1').then(() => true, e => { console.error('[db]', e.message); return false; });
module.exports = { enabled, query, healthy };
