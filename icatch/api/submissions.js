// Read-only list of intake submissions, protected by ADMIN_KEY.
import { list } from '@vercel/blob';
import { keyOk, esc, httpsOnly } from './_lib.js';

export default async function handler(req, res) {
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('Cache-Control', 'no-store');
  if (!keyOk(req.query.key, process.env.ADMIN_KEY)) return res.status(403).send('Not allowed');
  const { blobs } = await list({ prefix: 'intake/', limit: 1000 });
  const subs = (await Promise.all(blobs.filter(b => b.pathname.endsWith('.json'))
    .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt)).slice(0, 200)
    .map(async b => { try { return { b, j: await (await fetch(b.url)).json() }; } catch { return { b, j: null }; } })));
  const fileLinks = arr => (arr || []).map(f => httpsOnly(f.url) ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.name)}</a>` : '').filter(Boolean).join(' · ') || '<span class=m>none</span>';
  const card = ({ b, j }) => {
    if (!j) return `<section><h2>Unreadable entry</h2><a href="${esc(b.url)}">raw</a></section>`;
    const d = j.data || {}, bz = d.business || {}, br = d.brand || {};
    const products = (d.products || []).map(p => `<tr><td>${esc(p.name)}</td><td>${esc(p.model)}</td><td>${esc(p.category)}</td><td>${esc(p.remove ? 'REMOVE' : '')}</td><td>${fileLinks(p.photos)}</td><td>${fileLinks(p.datasheets)}</td></tr>`).join('');
    return `<section><h2>${esc(bz.company || 'No company name')}</h2>
      <p class=m>${esc(new Date(j.submittedAt).toLocaleString('en-GB', { timeZone: 'Asia/Karachi' }))} (PKT) · <a href="${esc(b.url)}" target="_blank" rel="noopener">full answers (JSON)</a></p>
      <p><b>Contact:</b> ${esc(bz.contactName)} · ${esc(bz.phone)} · WhatsApp ${esc(bz.whatsapp)} · ${esc(bz.email)}<br><b>Relationship to iCatch:</b> ${esc(d.authorisation?.relationship)}</p>
      <p><b>Logo files:</b> ${fileLinks(br.logoFiles)}<br><b>Authorisation documents:</b> ${fileLinks(d.authorisation?.documents)}</p>
      <table><tr><th>Product</th><th>Model</th><th>Category</th><th></th><th>Photos</th><th>Datasheets</th></tr>${products}</table></section>`;
  };
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(200).send(`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta name=robots content=noindex><title>Intake submissions</title>
<style>body{font:15px/1.5 system-ui,sans-serif;margin:0;padding:24px;background:#f4f5f7;color:#1b1f24}h1{margin:0 0 16px}section{background:#fff;border:1px solid #e3e6ea;border-radius:8px;padding:20px;margin-bottom:16px;overflow-x:auto}h2{margin:0 0 4px;font-size:20px}.m{color:#5f6b77}table{border-collapse:collapse;width:100%;font-size:14px}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #e3e6ea;vertical-align:top}a{color:#d7191f}</style>
<h1>Intake submissions (${subs.length})</h1>${subs.map(card).join('') || '<p>No submissions yet.</p>'}`);
}
