// ── iCatch range · Surveillance Systems ── shared site code (static, no server)
const SITE = {
  business: 'Surveillance Systems',
  phone: '+92 21 3438 6970',
  phoneHref: '+922134386970',
  whatsapp: '923000422824',
  email: 'surveillancesystems.ss@gmail.com',
  address: 'Suite # 01, First Floor, 1/3-B, Main Shahra-e-Faisal, Karachi',
  hours: 'Mon–Sat, 10:00 AM – 7:00 PM',
  mainSite: 'https://sscctv.net'
};

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const waLink = text => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;
const findProduct = id => PRODUCTS.find(p => p.id === id);
const modelOf = p => p.specs.Model || p.name;

// ── Enquiry list (kept in this browser only) ─────────────────────────────────
const LIST_KEY = 'icatch-enquiry';
const List = {
  read() {
    try { return (JSON.parse(localStorage.getItem(LIST_KEY)) || []).filter(i => findProduct(i.id)); } catch (_) { return []; }
  },
  write(items) { try { localStorage.setItem(LIST_KEY, JSON.stringify(items)); } catch (_) {} updateCount(); },
  add(id, qty = 1) {
    const items = List.read(); const it = items.find(i => i.id === id);
    if (it) it.qty = Math.min(999, it.qty + qty); else items.push({ id, qty });
    List.write(items);
  },
  set(id, qty) { List.write(List.read().map(i => i.id === id ? { ...i, qty: Math.max(1, Math.min(999, qty || 1)) } : i)); },
  remove(id) { List.write(List.read().filter(i => i.id !== id)); },
  clear() { List.write([]); },
  count() { return List.read().reduce((s, i) => s + i.qty, 0); }
};
function updateCount() {
  const n = List.count();
  document.querySelectorAll('.basket-count').forEach(el => { el.textContent = n || ''; el.classList.toggle('has', n > 0); });
}

function toast(msg) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2400);
}

const ICON = {
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
  tool: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0 5 5L22 14l-8 8-2.3-2.3a4 4 0 0 0-5-5L2 10l8-8z"/></svg>',
  truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 4h14v12H1zM15 9h4l3 3v4h-7"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/></svg>',
  shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h18l-1-5H4z"/><path d="M5 9v11h14V9"/><path d="M10 20v-6h4v6"/></svg>',
  factory: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20V9l6 4V9l6 4V4h8v16z"/></svg>',
  building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20"/><path d="M9 6h1M14 6h1M9 10h1M14 10h1M9 14h1M14 14h1M10 22v-4h4v4"/></svg>',
  basket: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11V6a3 3 0 0 1 6 0v5"/><path d="M4 8h16l-1 13H5z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  wa: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M17.5 14.4c-.3-.15-1.7-.85-2-.94-.26-.1-.45-.15-.64.15-.19.28-.73.94-.9 1.13-.16.19-.33.21-.61.07-.3-.15-1.24-.46-2.36-1.46-.87-.78-1.46-1.73-1.63-2.02-.17-.29-.02-.44.13-.59.13-.13.29-.33.44-.5.15-.17.19-.29.29-.48.1-.19.05-.36-.02-.5-.08-.15-.64-1.55-.88-2.12-.23-.55-.47-.48-.64-.49h-.55c-.19 0-.5.07-.76.36-.26.29-1 .98-1 2.38s1.02 2.76 1.17 2.95c.14.19 2.01 3.08 4.88 4.32.68.29 1.21.47 1.63.6.68.22 1.31.19 1.8.11.55-.08 1.7-.69 1.94-1.36.24-.67.24-1.24.17-1.36-.07-.12-.26-.19-.55-.34zM12 2a10 10 0 0 0-8.5 15.3L2 22l4.8-1.5A10 10 0 1 0 12 2z"/></svg>'
};

function productCard(p) {
  const href = `/product?id=${encodeURIComponent(p.id)}`;
  return `
  <article class="product-card">
    <a href="${href}" class="product-media">
      ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ''}
      <img src="/img/${esc(p.img)}" alt="iCatch ${esc(p.name)} ${esc(p.specs.Model || '')}" loading="lazy">
    </a>
    <div class="product-body">
      <span class="product-tag">${esc(p.specs.Model || 'H.265 range')}</span>
      <h3><a href="${href}">${esc(p.name)}</a></h3>
      <div class="product-foot">
        <a class="price-link" href="${waLink(`Hi, please share the price for iCatch ${p.name} (${modelOf(p)}).`)}" target="_blank" rel="noopener">Get price ›</a>
        <button class="btn btn-ghost btn-sm" data-add="${esc(p.id)}">+ Enquiry</button>
      </div>
    </div>
  </article>`;
}

function renderChrome() {
  const here = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  const act = h => (here === h ? 'active' : '');
  const byCat = c => PRODUCTS.filter(p => p.category === c).map(p => `<li><a href="/product?id=${p.id}">${esc(p.name)}</a></li>`).join('');
  const header = document.getElementById('site-header');
  if (header) {
    header.insertAdjacentHTML('beforebegin', `
      <div class="topbar"><div class="wrap">
        <span class="topbar-msg">Genuine iCatch from ${SITE.business}, Karachi · since 2000</span>
        <span class="topbar-links"><a href="tel:${SITE.phoneHref}">${SITE.phone}</a><a href="https://wa.me/${SITE.whatsapp}" target="_blank" rel="noopener">WhatsApp</a><a href="${SITE.mainSite}">sscctv.net</a></span>
      </div></div>`);
    header.className = 'site-header';
    header.innerHTML = `
      <nav class="wrap nav" aria-label="Main">
        <a href="/" class="logo" aria-label="iCatch by Surveillance Systems, home">
          <img src="/img/brand-icatch.png" alt="iCatch" class="logo-brand" width="228" height="62">
          <span class="logo-sep"></span>
          <img src="/img/ss-logo.png" alt="Surveillance Systems" class="logo-dealer" width="653" height="261">
        </a>
        <div class="nav-links" id="nav-links">
          <div class="nav-item"><a href="/shop" class="${act('/shop')}">Products</a>
            <div class="mega"><div class="wrap">
              <div><h4>IP / Network cameras</h4><ul>${byCat('ip')}</ul></div>
              <div><h4>AHD cameras</h4><ul>${byCat('ahd')}</ul></div>
              <div><h4>Recorders</h4><ul>${byCat('recorders')}</ul><p style="margin-top:18px"><a href="/shop" class="link-arrow">All products</a></p></div>
              <div class="mega-promo"><img src="/img/icatch-8mp-network-bullet-camera-model-in-bla801b-psd-300x208.jpg" alt=""><div><b>8MP 4K bullet</b><p class="muted" style="margin:4px 0 8px;font-size:14px">Top of the iCatch range for wide areas.</p><a href="/product?id=in-bla801b-psd" class="link-arrow">Explore</a></div></div>
            </div></div>
          </div>
          <div class="nav-item"><a href="/solutions" class="${act('/solutions')}">Solutions</a></div>
          <div class="nav-item"><a href="/installation" class="${act('/installation')}">Installation &amp; Support</a></div>
          <div class="nav-item"><a href="/faq" class="${act('/faq')}">FAQ</a></div>
          <div class="nav-item"><a href="/quote" class="${act('/quote')}">Where to Buy</a></div>
        </div>
        <div class="nav-actions">
          <a href="/quote" class="basket-link" aria-label="Enquiry list">${ICON.basket}<span class="basket-count"></span></a>
          <a href="/quote" class="btn btn-primary btn-sm">Get a quote</a>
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
            <img src="/img/ss-logo-white.png" alt="Surveillance Systems" style="height:48px;width:auto;margin-bottom:16px">
            <p>Genuine iCatch cameras and recorders: retail, bulk supply for dealers, and professional installation across Pakistan since 2000.</p>
          </div>
          <div><h4>Products</h4><ul>
            <li><a href="/shop?category=ip">IP / Network cameras</a></li><li><a href="/shop?category=ahd">AHD cameras</a></li><li><a href="/shop?category=recorders">DVR / NVR recorders</a></li></ul></div>
          <div><h4>Solutions</h4><ul>
            <li><a href="/solutions#home">Homes</a></li><li><a href="/solutions#retail">Retail</a></li><li><a href="/solutions#office">Offices &amp; banks</a></li><li><a href="/solutions#industrial">Industrial</a></li></ul></div>
          <div><h4>Support</h4><ul>
            <li><a href="/installation">Installation</a></li><li><a href="/faq">FAQ</a></li><li><a href="/quote">Get a quote</a></li><li><a href="${SITE.mainSite}">All brands: sscctv.net</a></li></ul></div>
          <div><h4>Contact</h4><ul>
            <li><a href="tel:${SITE.phoneHref}">${SITE.phone}</a></li>
            <li><a href="https://wa.me/${SITE.whatsapp}" target="_blank" rel="noopener">WhatsApp 0300 0422824</a></li>
            <li><a href="mailto:${SITE.email}" style="word-break:break-all">${SITE.email}</a></li>
            <li>${SITE.address}</li><li>${SITE.hours}</li></ul></div>
        </div>
        <div class="footer-bottom"><span>© ${new Date().getFullYear()} Surveillance Systems – Innovative Solutions.</span><span>iCatch is a trademark of its respective owner. Sold and installed by Surveillance Systems.</span></div>
      </div>`;
  }
  if (!document.querySelector('.wa-float')) {
    document.body.insertAdjacentHTML('beforeend', `<a class="wa-float" href="${waLink('Hi, I have a question about iCatch CCTV.')}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">${ICON.wa}</a>`);
  }
}

document.addEventListener('click', e => {
  const btn = e.target.closest('[data-add]');
  if (btn) { e.preventDefault(); List.add(btn.dataset.add); toast('Added to your enquiry'); }
});

document.addEventListener('DOMContentLoaded', () => {
  renderChrome();
  updateCount();
  document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = ICON[el.dataset.icon] || ''; });
});
