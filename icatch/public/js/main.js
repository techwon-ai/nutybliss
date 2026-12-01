// ── iCatch shared site code ──────────────────────────────────────────────────
// EDIT THESE before launch: they appear in the header, footer and contact areas.
const SITE = {
  phone: '+92 300 0000000',
  whatsapp: '923000000000',
  email: 'hello@icatch.example',
  city: 'Lahore, Pakistan',
  hours: 'Mon–Sat, 9am–7pm'
};

const API = '/api';
const fmt = n => 'Rs. ' + Number(n).toLocaleString('en-PK');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function api(path, opts = {}) {
  const res = await fetch(API + path, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  const data = await res.json().catch(() => ({ success: false }));
  return { ok: res.ok, ...data };
}

const Basket = {
  get: () => api('/basket'),
  add: (productId, qty = 1) => api('/basket', { method: 'POST', body: { productId, qty } }),
  set: (productId, qty) => api('/basket/' + encodeURIComponent(productId), { method: 'PUT', body: { qty } }),
  remove: productId => api('/basket/' + encodeURIComponent(productId), { method: 'DELETE' })
};

function setBasketCount(count) {
  document.querySelectorAll('.basket-count').forEach(el => {
    el.textContent = count || '';
    el.classList.toggle('has', count > 0);
  });
}
async function refreshBasket() {
  try { const b = await Basket.get(); setBasketCount(b.count); } catch (_) {}
}
async function addToBasket(id, qty = 1) {
  const r = await Basket.add(id, qty);
  if (r.success) { setBasketCount(r.count); toast('Added to your quote'); }
  else toast(r.message || 'Could not add that item');
}

function toast(msg) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), 2400);
}

// ── Icons & product art (inline SVG, inherits currentColor) ─────────────────
const ICON = {
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
  tool: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0 5 5L22 14l-8 8-2.3-2.3a4 4 0 0 0-5-5L2 10l8-8z"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/></svg>',
  shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h18l-1-5H4z"/><path d="M5 9v11h14V9"/><path d="M10 20v-6h4v6"/></svg>',
  factory: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20V9l6 4V9l6 4V4h8v16z"/></svg>',
  crane: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22V3h2v19M3 22h8M8 4h13M8 4l-4 3M18 4v6"/><rect x="16" y="10" width="4" height="3"/></svg>',
  building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20"/><path d="M9 6h1M14 6h1M9 10h1M14 10h1M9 14h1M14 14h1M10 22v-4h4v4"/></svg>',
  basket: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11V6a3 3 0 0 1 6 0v5"/><path d="M4 8h16l-1 13H5z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
};

const ART = {
  bullet: '<svg viewBox="0 0 200 140" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><rect x="40" y="38" width="120" height="44" rx="10" fill="#1d2632"/><path d="M40 46h-8a6 6 0 0 0 0 28h8" fill="#0e1218"/><circle cx="34" cy="60" r="7" fill="#05070a"/><circle cx="34" cy="60" r="3" fill="#ffc21a" stroke="none"/><path d="M150 32h18v56h-18" fill="#1d2632"/><path d="M110 82v20M86 102h48M110 102v18M92 120h36"/></svg>',
  dome: '<svg viewBox="0 0 200 140" fill="none" stroke="currentColor" stroke-width="3"><rect x="40" y="30" width="120" height="16" rx="6" fill="#1d2632"/><path d="M52 46a48 48 0 0 0 96 0" fill="#141b24"/><circle cx="100" cy="66" r="18" fill="#05070a"/><circle cx="100" cy="66" r="7" fill="#ffc21a" stroke="none"/></svg>',
  turret: '<svg viewBox="0 0 200 140" fill="none" stroke="currentColor" stroke-width="3"><rect x="44" y="22" width="112" height="18" rx="7" fill="#1d2632"/><circle cx="100" cy="82" r="42" fill="#1d2632"/><circle cx="100" cy="82" r="26" fill="#0e1218"/><circle cx="100" cy="82" r="14" fill="#05070a"/><circle cx="100" cy="82" r="5" fill="#ffc21a" stroke="none"/><circle cx="76" cy="66" r="3" fill="currentColor"/><circle cx="124" cy="66" r="3" fill="currentColor"/></svg>',
  ptz: '<svg viewBox="0 0 200 140" fill="none" stroke="currentColor" stroke-width="3"><path d="M80 10h40v18H80z" fill="#1d2632"/><path d="M60 28h80a6 6 0 0 1 6 6v6H54v-6a6 6 0 0 1 6-6z" fill="#1d2632"/><circle cx="100" cy="86" r="44" fill="#1d2632"/><path d="M60 86a40 40 0 0 0 80 0" fill="#0b0f14"/><circle cx="100" cy="98" r="14" fill="#05070a"/><circle cx="100" cy="98" r="5" fill="#ffc21a" stroke="none"/></svg>',
  wifi: '<svg viewBox="0 0 200 140" fill="none" stroke="currentColor" stroke-width="3"><circle cx="100" cy="58" r="38" fill="#1d2632"/><circle cx="100" cy="58" r="18" fill="#05070a"/><circle cx="100" cy="58" r="6" fill="#ffc21a" stroke="none"/><path d="M80 94h40l10 30H70z" fill="#141b24"/><path d="M150 30a24 24 0 0 1 0 30M160 22a36 36 0 0 1 0 46"/></svg>',
  nvr: '<svg viewBox="0 0 200 140" fill="none" stroke="currentColor" stroke-width="3"><rect x="22" y="48" width="156" height="44" rx="6" fill="#1d2632"/><path d="M36 92v8M164 92v8"/><circle cx="40" cy="70" r="4" fill="#34d399" stroke="none"/><circle cx="54" cy="70" r="4" fill="#ffc21a" stroke="none"/><path d="M80 62h80M80 70h80M80 78h80" stroke-width="2" opacity=".5"/></svg>',
  kit: '<svg viewBox="0 0 200 140" fill="none" stroke="currentColor" stroke-width="3"><rect x="30" y="80" width="140" height="34" rx="5" fill="#1d2632"/><circle cx="46" cy="97" r="3" fill="#34d399" stroke="none"/><rect x="34" y="24" width="56" height="24" rx="6" fill="#1d2632"/><circle cx="30" cy="36" r="6" fill="#05070a"/><rect x="110" y="24" width="56" height="24" rx="6" fill="#1d2632"/><circle cx="106" cy="36" r="6" fill="#05070a"/><path d="M62 48v32M138 48v32" stroke-dasharray="4 4"/></svg>',
  storage: '<svg viewBox="0 0 200 140" fill="none" stroke="currentColor" stroke-width="3"><rect x="50" y="16" width="100" height="112" rx="8" fill="#1d2632"/><circle cx="100" cy="64" r="32" fill="#0e1218"/><circle cx="100" cy="64" r="6" fill="#ffc21a" stroke="none"/><path d="M100 64l26 22"/></svg>',
  power: '<svg viewBox="0 0 200 140" fill="none" stroke="currentColor" stroke-width="3"><rect x="56" y="18" width="88" height="110" rx="8" fill="#1d2632"/><rect x="70" y="32" width="60" height="26" rx="3" fill="#0e1218"/><path d="M104 36l-10 12h10l-6 8" stroke="#ffc21a"/><circle cx="100" cy="96" r="12"/><path d="M100 88v8"/></svg>',
  cable: '<svg viewBox="0 0 200 140" fill="none" stroke="currentColor" stroke-width="3"><circle cx="90" cy="70" r="50" fill="#1d2632"/><circle cx="90" cy="70" r="16" fill="#0e1218"/><path d="M90 30a40 40 0 0 1 40 40M90 40a30 30 0 0 1 30 30" opacity=".5"/><path d="M140 70h30v16h12" stroke="#ffc21a"/></svg>'
};

function productCard(p) {
  return `
  <article class="product-card">
    <a href="/product?id=${encodeURIComponent(p.id)}" class="product-media" aria-label="${esc(p.name)}">
      ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ''}
      ${ART[p.type] || ART.bullet}
    </a>
    <div class="product-body">
      <h3><a href="/product?id=${encodeURIComponent(p.id)}">${esc(p.name)}</a></h3>
      <div class="product-tag">${esc(p.tagline)}</div>
      <div class="product-foot">
        <div class="price">${fmt(p.price)}${p.original ? `<s>${fmt(p.original)}</s>` : ''}</div>
        <button class="btn btn-ghost btn-sm" data-add="${esc(p.id)}">+ Quote</button>
      </div>
    </div>
  </article>`;
}

// ── Header & footer ──────────────────────────────────────────────────────────
const LOGO = `<svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#ffc21a"/><path d="M5 16s4-7 11-7 11 7 11 7-4 7-11 7S5 16 5 16z" fill="#0a0d12"/><circle cx="16" cy="16" r="4" fill="#ffc21a"/><circle cx="16" cy="16" r="1.6" fill="#ff4136"/></svg>`;

function renderChrome() {
  const here = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  const links = [['/shop', 'Products'], ['/solutions', 'Solutions'], ['/installation', 'Installation'], ['/faq', 'FAQ']];
  const header = document.getElementById('site-header');
  if (header) {
    header.className = 'site-header';
    header.innerHTML = `
      <nav class="wrap nav" aria-label="Main">
        <a href="/" class="logo">${LOGO}<span>i<b>Catch</b></span></a>
        <div class="nav-links" id="nav-links">
          ${links.map(([h, t]) => `<a href="${h}" class="${here === h ? 'active' : ''}">${t}</a>`).join('')}
        </div>
        <div class="nav-actions">
          <a href="/quote" class="basket-link" aria-label="Quote basket">${ICON.basket}<span class="basket-count"></span></a>
          <a href="/quote#survey" class="btn btn-primary btn-sm">Free site survey</a>
          <button class="menu-btn" aria-label="Menu" aria-expanded="false" aria-controls="nav-links">${ICON.menu}</button>
        </div>
      </nav>`;
    const btn = header.querySelector('.menu-btn');
    btn.addEventListener('click', () => {
      const open = document.getElementById('nav-links').classList.toggle('open');
      btn.setAttribute('aria-expanded', open);
    });
  }
  const footer = document.getElementById('site-footer');
  if (footer) {
    footer.className = 'site-footer';
    footer.innerHTML = `
      <div class="wrap">
        <div class="footer-grid">
          <div>
            <a href="/" class="logo" style="color:var(--text);margin-bottom:14px">${LOGO}<span>i<b>Catch</b></span></a>
            <p>CCTV and surveillance systems for homes, shops, factories and construction sites — supplied, installed and supported.</p>
          </div>
          <div><h4>Explore</h4><ul>
            <li><a href="/shop">Products</a></li><li><a href="/solutions">Solutions</a></li>
            <li><a href="/installation">Installation</a></li><li><a href="/faq">FAQ</a></li></ul></div>
          <div><h4>Contact</h4><ul>
            <li><a href="tel:${SITE.phone.replace(/\s/g, '')}">${SITE.phone}</a></li>
            <li><a href="https://wa.me/${SITE.whatsapp}" rel="noopener">WhatsApp</a></li>
            <li><a href="mailto:${SITE.email}">${SITE.email}</a></li>
            <li>${SITE.city}</li><li>${SITE.hours}</li></ul></div>
          <div><h4>Security tips, monthly</h4>
            <p style="margin:0">No spam. One useful email a month.</p>
            <form class="subscribe" id="subscribe-form">
              <input type="email" name="email" placeholder="you@email.com" required aria-label="Email address">
              <button class="btn btn-primary btn-sm">Join</button>
            </form></div>
        </div>
        <div class="footer-bottom"><span>© ${new Date().getFullYear()} iCatch. All rights reserved.</span><span class="mono">● REC 24/7</span></div>
      </div>`;
    footer.querySelector('#subscribe-form').addEventListener('submit', async e => {
      e.preventDefault();
      const input = e.target.email;
      const r = await api('/subscribe', { method: 'POST', body: { email: input.value } });
      toast(r.success ? 'You\'re subscribed.' : (r.message || 'Something went wrong'));
      if (r.success) input.value = '';
    });
  }
}

document.addEventListener('click', e => {
  const btn = e.target.closest('[data-add]');
  if (btn) { e.preventDefault(); addToBasket(btn.dataset.add); }
});

document.addEventListener('DOMContentLoaded', () => {
  renderChrome();
  refreshBasket();
  document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = ICON[el.dataset.icon] || ''; });
});
