// Saves one intake submission as a JSON file in Vercel Blob.
import { put } from '@vercel/blob';
import { keyOk } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { key, data } = req.body || {};
  if (!keyOk(key, process.env.INTAKE_KEY)) return res.status(403).json({ error: 'This form link is not valid.' });
  if (!data || typeof data !== 'object') return res.status(400).json({ error: 'Missing form data.' });
  const json = JSON.stringify({ submittedAt: new Date().toISOString(), data }, null, 2);
  if (json.length > 2_000_000) return res.status(413).json({ error: 'Submission too large.' });
  const name = String(data?.business?.company || 'client').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'client';
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  try {
    const blob = await put(`intake/${stamp}-${name}.json`, json, { access: 'public', addRandomSuffix: true, contentType: 'application/json' });
    res.status(200).json({ ok: true, ref: blob.pathname.split('/').pop().replace(/\.json$/, '') });
  } catch (e) {
    res.status(500).json({ error: 'Could not save. Please try again.' });
  }
}
