// Bundle cards (homepage + bundles page). Savings are worked out from today's jar prices.
const PACK_COLOURS = ['#4d1590', '#cf3a22', '#0c4f57', '#8a351c', '#5c0d0a', '#b84a06', '#2a1207'];
async function renderBundles(el, limit) {
  try {
    const [b, p] = await Promise.all(['bundles', 'products'].map(x => fetch('/api/' + x).then(r => r.json())));
    const list = limit ? b.data.slice(0, limit) : b.data;
    el.innerHTML = '';
    list.forEach((x, i) => {
      const jars = (x.productIds || []).map(id => p.data.find(d => d.id === id)).filter(Boolean);
      const save = jars.length ? jars.reduce((s, j) => s + j.price, 0) - x.price : 0;
      const fl = x.itemFlavors || jars.map(j => j.flavor), mid = (Math.min(fl.length, 4) - 1) / 2;
      const card = document.createElement('article'); card.className = 'pack'; card.style.setProperty('--pc', PACK_COLOURS[i % PACK_COLOURS.length]);
      const row = document.createElement('div'); row.className = 'jars'; row.dataset.n = Math.min(fl.length, 4);
      fl.slice(0, 4).forEach((f, n) => { const im = new Image(900, 900); im.src = `/images/jar-${f}.webp`; im.alt = ''; im.loading = 'lazy'; im.style.setProperty('--r', (n - mid) * 7 + 'deg'); row.append(im); });
      const h = document.createElement('h3'); h.textContent = x.name;
      const d = document.createElement('p'); d.textContent = [...new Set(x.items || [])].map(t => { const c = x.items.filter(y => y === t).length; return (c > 1 ? c + ' × ' : '') + t; }).join(', ');
      const pr = document.createElement('div'); pr.className = 'pr'; pr.innerHTML = `<b>${formatPrice(x.price)}</b>` + (save > 0 ? `<span>You save ${formatPrice(save)}</span>` : '');
      const btn = document.createElement('button'); btn.className = 'pill'; btn.type = 'button'; btn.textContent = 'Add to Cart';
      btn.addEventListener('click', () => addPack('/api/cart/bundle', { bundleId: x.id }, btn));
      card.append(row, h, d, pr, btn); el.append(card);
    });
  } catch (e) { el.innerHTML = '<p>Bundles could not load. Please refresh the page.</p>'; }
}
async function addPack(url, body, btn) {
  const label = btn.textContent; btn.disabled = true; btn.textContent = 'Adding…';
  let ok = false, msg = "That didn't work. Please try again.";
  try {
    const r = await (await fetch(url, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json();
    ok = r.success; msg = ok ? 'Bundle added to your cart' : (r.message || msg);
  } catch (_) {}
  showToast(msg); if (ok) { refreshCartBadge(); if (window.fbq) fbq('track', 'AddToCart', { content_type: 'product_group', currency: 'PKR' }); }
  btn.textContent = ok ? 'Added' : label; setTimeout(() => { btn.textContent = label; btn.disabled = false; }, ok ? 1600 : 0);
  return ok;
}
{ const g = document.getElementById('bundles-grid'); if (g) renderBundles(g, +g.dataset.limit || 0); }
