// ─── NUTYBLISS shared utilities ───────────────────────────────────────────────

// ── Meta (Facebook) Pixel base code is loaded in each page's <head>.
//    Events below (AddToCart, Purchase) fire through the global window.fbq. ──

const API = '/api';

// ── Brand social + contact (update these with the real accounts) ───────────────
const NB_SOCIAL = {
  instagram: 'https://instagram.com/nutybliss',
  facebook:  'https://facebook.com/nutybliss',
  tiktok:    'https://tiktok.com/@nutybliss',
  youtube:   'https://youtube.com/@nutybliss',
  whatsapp:  'https://wa.me/923422649060'
};
const NB_CONTACT = {
  email: 'business.nutybliss@gmail.com',
  phone: '+92 342 2649060',
  address: 'Lahore, Pakistan'
};

// ── Cart helpers ──────────────────────────────────────────────────────────────
const Cart = {
  async get() {
    const r = await fetch(`${API}/cart`, { credentials: 'include' });
    return r.json();
  },
  async add(productId, qty = 1) {
    const r = await fetch(`${API}/cart`, {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, qty })
    });
    return r.json();
  },
  async update(cartItemId, qty) {
    const r = await fetch(`${API}/cart/${cartItemId}`, {
      method: 'PUT', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qty })
    });
    return r.json();
  },
  async remove(cartItemId) {
    const r = await fetch(`${API}/cart/${cartItemId}`, {
      method: 'DELETE', credentials: 'include'
    });
    return r.json();
  },
  async clear() {
    const r = await fetch(`${API}/cart`, { method: 'DELETE', credentials: 'include' });
    return r.json();
  }
};

// ── Update cart badge in nav ──────────────────────────────────────────────────
async function refreshCartBadge() {
  try {
    const { count } = await Cart.get();
    document.querySelectorAll('.cart-count').forEach(el => {
      el.textContent = count > 0 ? count : '';
    });
  } catch (_) {}
}

// ── Toast notification ────────────────────────────────────────────────────────
function showToast(msg, duration = 2600) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), duration);
}

// ── Buy Now: add then go straight to checkout ─────────────────────────────────
async function handleBuyNow(productId, btn) {
  if (btn) { btn.disabled = true; btn.textContent = 'Processing…'; }
  try {
    const data = await Cart.add(productId, 1);
    if (data.success) {
      try { if (window.fbq) fbq('track', 'AddToCart', { content_ids: [productId], currency: 'PKR' }); } catch(e) {}
      try { if (window.fbq) fbq('track', 'InitiateCheckout'); } catch(e) {}
      window.location.href = '/cart.html';
    } else {
      showToast('Something went wrong. Try again.');
      if (btn) { btn.disabled = false; btn.textContent = '⚡ Buy Now'; }
    }
  } catch (e) {
    showToast('Network error. Try again.');
    if (btn) { btn.disabled = false; btn.textContent = '⚡ Buy Now'; }
  }
}

// ── Add to cart handler ───────────────────────────────────────────────────────
async function handleAddToCart(productId, btn) {
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Adding…';
  }
  try {
    const data = await Cart.add(productId, 1);
    if (data.success) {
      showToast('🥜 Added to cart!');
      try { if (window.fbq) fbq('track', 'AddToCart', { content_ids: [productId], currency: 'PKR' }); } catch(e) {}
      refreshCartBadge();
      if (btn) {
        btn.textContent = 'Added!';
        btn.classList.add('added');
        setTimeout(() => {
          btn.textContent = 'Add to Cart';
          btn.classList.remove('added');
          btn.disabled = false;
        }, 1800);
      }
    } else {
      showToast('Something went wrong. Try again.');
      if (btn) { btn.disabled = false; btn.textContent = 'Add to Cart'; }
    }
  } catch (e) {
    showToast('Network error. Try again.');
    if (btn) { btn.disabled = false; btn.textContent = 'Add to Cart'; }
  }
}

// ── Format price (PKR) ───────────────────────────────────────────────────────
function formatPrice(n) { return 'Rs. ' + Number(n).toLocaleString('en-PK'); }

// ── Jar image by flavor ───────────────────────────────────────────────────────
function jarImg(flavor, size = 200, alt = '') {
  const map = {
    classic:   '/images/jar-classic.webp',
    crunchy:   '/images/jar-crunchy.webp',
    choco:     '/images/jar-choco.webp',
    chocoChip: '/images/jar-chocoChip.webp',
    honey:     '/images/jar-honey.webp',
    protein:   '/images/jar-classic.webp'
  };
  const src = map[flavor] || map.classic;
  return `<img src="${src}" alt="${alt || flavor + ' peanut butter'}" width="${size}" height="${size}" style="object-fit:contain;width:${size}px;height:${size}px;filter:drop-shadow(0 8px 16px rgba(0,0,0,0.18));" loading="lazy" />`;
}

// kept for CSS fallback usage
function jarClass(flavor) {
  const map = {
    classic: 'jar-classic', crunchy: 'jar-crunchy',
    choco: 'jar-choco', chocoChip: 'jar-chocoChip',
    honey: 'jar-honey', protein: 'jar-protein'
  };
  return map[flavor] || 'jar-classic';
}

// ── Render stars ─────────────────────────────────────────────────────────────
function renderStars(n) { return '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n)); }

// ── Highlight active nav link ─────────────────────────────────────────────────
function setActiveNav() {
  const path = window.location.pathname;
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === path || (path === '/' && href === '/index.html') || path.includes(href.replace('.html', ''))) {
      a.classList.add('active');
    }
  });
}

// ── FAQ accordion ────────────────────────────────────────────────────────────
function initFaqAccordion(container) {
  container.querySelectorAll('.faq-q').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const isOpen = item.classList.contains('open');
      container.querySelectorAll('.faq-item').forEach(i => {
        i.classList.remove('open');
        i.querySelector('.faq-a').style.display = 'none';
        i.querySelector('.faq-icon').textContent = '+';
      });
      if (!isOpen) {
        item.classList.add('open');
        item.querySelector('.faq-a').style.display = 'block';
        item.querySelector('.faq-icon').textContent = '−';
      }
    });
  });
}

// ── Nav HTML shared ──────────────────────────────────────────────────────────
function renderNav() {
  return `
    <div class="promo-bar"><span>Free delivery above Rs. 1,999</span><span>Pakistan's cleanest peanut butter</span><span>Use code NUTY10 for 10% off</span></div>
    <nav class="nav">
      <a href="/index.html" class="nav-logo">
        <img src="/images/logo-small.webp" alt="NUTYBLISS" style="height:44px;width:auto;object-fit:contain;" />
      </a>
      <div class="nav-links" id="nav-links">
        <a href="/shop.html">Shop</a>
        <a href="/bundles.html">Bundles</a>
        <a href="/story.html">Story</a>
        <a href="/faq.html">FAQ</a>
        <a href="/reviews.html">Reviews</a>
        <a href="/contact.html">Contact</a>
      </div>
      <div class="nav-right">
        <a href="/cart.html" class="nav-cart">
          Cart <span class="cart-count"></span>
        </a>
        <button class="nav-menu" type="button" aria-expanded="false" aria-controls="nav-links" onclick="const o=document.getElementById('nav-links').classList.toggle('open');this.setAttribute('aria-expanded',o)">Menu</button>
      </div>
    </nav>`;
}

// ── Footer HTML shared ───────────────────────────────────────────────────────
function renderFooter() {
  return `
    <footer class="footer">
      <div class="footer-top">
        <img class="footer-nutty" src="/images/mascot-small.webp" alt="" width="280" height="280" loading="lazy" />
        ${['No Palm Oil','No Added Sugar','High Protein','Non-GMO'].map(t=>`<div class="footer-badge-item"><div class="footer-badge-icon"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></div> ${t}</div>`).join('')}
      </div>
      <div class="footer-main">
        <div class="footer-grid">
          <div>
            <img src="/images/logo-small.webp" alt="NUTYBLISS" style="height:66px;width:auto;object-fit:contain;margin-bottom:10px;background:#f5ead0;padding:7px 10px;border-radius:12px;" />
            <div class="footer-brand-sub">Spoonfuls of pure peanut joy. Stone-ground. No junk. No compromises. Just the good stuff.</div>
            <div class="footer-socials">
              <a href="${NB_SOCIAL.instagram}" target="_blank" rel="noopener" class="footer-social" aria-label="Instagram"><svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor"><path d="M12 2c2.72 0 3.06.01 4.12.06 1.07.05 1.8.22 2.43.47.66.25 1.22.6 1.77 1.15.56.56.9 1.11 1.15 1.77.25.63.41 1.36.47 2.43.05 1.07.06 1.4.06 4.12s-.01 3.06-.06 4.12c-.05 1.07-.22 1.8-.47 2.43a4.9 4.9 0 0 1-1.15 1.77c-.56.56-1.11.9-1.77 1.15-.63.25-1.36.41-2.43.47-1.07.05-1.4.06-4.12.06s-3.06-.01-4.12-.06c-1.07-.05-1.8-.22-2.43-.47a4.9 4.9 0 0 1-1.77-1.15 4.9 4.9 0 0 1-1.15-1.77c-.25-.63-.41-1.36-.47-2.43C2.01 15.06 2 14.72 2 12s.01-3.06.06-4.12c.05-1.07.22-1.8.47-2.43A4.9 4.9 0 0 1 3.68 3.68a4.9 4.9 0 0 1 1.77-1.15c.63-.25 1.36-.41 2.43-.47C8.94 2.01 9.28 2 12 2Zm0 1.8c-2.67 0-2.99.01-4.04.06-.98.04-1.5.2-1.86.34-.47.18-.8.4-1.15.75-.35.35-.57.68-.75 1.15-.14.36-.3.88-.34 1.86-.05 1.05-.06 1.37-.06 4.04s.01 2.99.06 4.04c.04.98.2 1.5.34 1.86.18.47.4.8.75 1.15.35.35.68.57 1.15.75.36.14.88.3 1.86.34 1.05.05 1.37.06 4.04.06s2.99-.01 4.04-.06c.98-.04 1.5-.2 1.86-.34.47-.18.8-.4 1.15-.75.35-.35.57-.68.75-1.15.14-.36.3-.88.34-1.86.05-1.05.06-1.37.06-4.04s-.01-2.99-.06-4.04c-.04-.98-.2-1.5-.34-1.86a3.1 3.1 0 0 0-.75-1.15 3.1 3.1 0 0 0-1.15-.75c-.36-.14-.88-.3-1.86-.34-1.05-.05-1.37-.06-4.04-.06Zm0 3.07a5.13 5.13 0 1 1 0 10.26 5.13 5.13 0 0 1 0-10.26Zm0 1.8a3.33 3.33 0 1 0 0 6.66 3.33 3.33 0 0 0 0-6.66Zm5.34-3.2a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Z"/></svg></a>
              <a href="${NB_SOCIAL.facebook}" target="_blank" rel="noopener" class="footer-social" aria-label="Facebook"><svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor"><path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.49 0-1.96.93-1.96 1.89v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07Z"/></svg></a>
              <a href="${NB_SOCIAL.tiktok}" target="_blank" rel="noopener" class="footer-social" aria-label="TikTok"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.3 0 .59.04.87.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.04-.1Z"/></svg></a>
              <a href="${NB_SOCIAL.youtube}" target="_blank" rel="noopener" class="footer-social" aria-label="YouTube"><svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor"><path d="M23.5 6.2a3 3 0 0 0-2.12-2.12C19.5 3.56 12 3.56 12 3.56s-7.5 0-9.38.52A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.12 2.12c1.88.52 9.38.52 9.38.52s7.5 0 9.38-.52a3 3 0 0 0 2.12-2.12A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.2 3.6-6.2 3.6Z"/></svg></a>
              <a href="${NB_SOCIAL.whatsapp}" target="_blank" rel="noopener" class="footer-social" aria-label="WhatsApp"><svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor"><path d="M.06 24l1.68-6.15a11.86 11.86 0 0 1-1.6-5.95C.14 5.34 5.5 0 12.08 0a11.82 11.82 0 0 1 8.42 3.5 11.75 11.75 0 0 1 3.48 8.4c0 6.56-5.37 11.9-11.95 11.9a12 12 0 0 1-5.72-1.46L.06 24Zm6.54-3.8c1.67.99 3.27 1.58 5.48 1.58 5.47 0 9.93-4.44 9.93-9.9a9.84 9.84 0 0 0-2.9-7 9.78 9.78 0 0 0-7-2.9c-5.48 0-9.94 4.44-9.94 9.9 0 2.1.61 3.67 1.65 5.32l-.99 3.62 3.76-.98Zm10.98-5.4c-.07-.12-.27-.2-.57-.35-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51l-.57-.01c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.42.25-.69.25-1.28.17-1.4Z"/></svg></a>
            </div>
          </div>
          <div>
            <h4>Shop</h4>
            <ul>
              <li><a href="/shop.html?flavor=classic">Classic Smooth</a></li>
              <li><a href="/shop.html?flavor=crunchy">Super Crunchy</a></li>
              <li><a href="/shop.html?flavor=choco">Choco Bliss</a></li>
              <li><a href="/shop.html?flavor=honey">Honey Drip</a></li>
            </ul>
          </div>
          <div>
            <h4>Help</h4>
            <ul>
              <li><a href="/cart.html">Track Order</a></li>
              <li><a href="/story.html">Our Story</a></li>
              <li><a href="/faq.html">Shipping Policy</a></li>
              <li><a href="/faq.html">Return Policy</a></li>
              <li><a href="/contact.html">Contact Us</a></li>
            </ul>
          </div>
          <div>
            <h4>Contact</h4>
            <div style="font-size:13px;opacity:0.85;line-height:1.5;display:grid;gap:9px;">
              <a href="mailto:${NB_CONTACT.email}" style="display:flex;align-items:center;gap:9px;color:inherit;text-decoration:none;"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>${NB_CONTACT.email}</a>
              <a href="tel:${NB_CONTACT.phone.replace(/[^0-9+]/g,'')}" style="display:flex;align-items:center;gap:9px;color:inherit;text-decoration:none;"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.5 2.1L8 9.6a16 16 0 0 0 6 6l1.1-1.1a2 2 0 0 1 2.1-.5c.9.3 1.8.5 2.7.6a2 2 0 0 1 1.7 2Z"/></svg>${NB_CONTACT.phone}</a>
              <span style="display:flex;align-items:center;gap:9px;"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z"/><circle cx="12" cy="10" r="3"/></svg>${NB_CONTACT.address}</span>
            </div>
            <div style="margin-top:14px;font-size:11px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:var(--orange);margin-bottom:8px;">Accepted Payments</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <span style="background:rgba(245,234,208,0.08);border:1px solid rgba(245,234,208,0.25);color:var(--bg);padding:4px 9px;border-radius:5px;font-size:11px;">Visa</span>
              <span style="background:rgba(245,234,208,0.08);border:1px solid rgba(245,234,208,0.25);color:var(--bg);padding:4px 9px;border-radius:5px;font-size:11px;">Mastercard</span>
              <span style="background:rgba(245,234,208,0.08);border:1px solid rgba(245,234,208,0.25);color:var(--bg);padding:4px 9px;border-radius:5px;font-size:11px;">COD</span>
            </div>
          </div>
        </div>
        <div class="footer-base">
          <span>© 2026 NUTYBLISS. All rights reserved.</span>
          <span>Made with 🥜 in Pakistan</span>
          <span>Developed by <a href="https://techwon.co" target="_blank" rel="noopener" style="color:var(--orange);font-weight:700;text-decoration:none;">techwon.co</a></span>
        </div>
      </div>
    </footer>`;
}

// ── Init on every page ────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Inject nav + footer
  const navEl = document.getElementById('site-nav');
  if (navEl) navEl.innerHTML = renderNav();
  const footerEl = document.getElementById('site-footer');
  if (footerEl) footerEl.innerHTML = renderFooter();

  setActiveNav();
  refreshCartBadge();

  // FAQ accordion if present
  const faqList = document.querySelector('.faq-list');
  if (faqList) initFaqAccordion(faqList);
});

/* ---- NUTYBLISS PWA (installable mobile app) ---- */
(function(){
  try{
    if(!document.querySelector('link[rel="manifest"]')){var l=document.createElement('link');l.rel='manifest';l.href='/manifest.webmanifest';document.head.appendChild(l);}
    var t=document.createElement('meta');t.name='theme-color';t.content='#5b2a8a';document.head.appendChild(t);
    var a=document.createElement('link');a.rel='apple-touch-icon';a.href='/images/icon-192.png';document.head.appendChild(a);
  }catch(e){}
  if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){});});}
})();

/* ---- NUTYBLISS live theme + SEO (set from the admin Theme Editor / SEO) ---- */
(function(){
  function applyTheme(t){
    if(!t)return;
    try{
      var r=document.documentElement.style;
      if(t.purple)r.setProperty('--purple',t.purple);
      if(t.orange)r.setProperty('--orange',t.orange);
      var pb=document.querySelector('.promo-bar');
      if(pb){
        if(t.announcementOn===false){pb.style.display='none';}
        else if(t.promoText){pb.replaceChildren.apply(pb,t.promoText.split('|').map(function(x){var e=document.createElement('span');e.textContent=x.trim();return e;}));}
      }
    }catch(e){}
  }
  function applySeo(s){
    if(!s)return;
    try{
      if(s.title)document.title=s.title;
      if(s.description){var m=document.querySelector('meta[name="description"]');if(m)m.setAttribute('content',s.description);}
    }catch(e){}
  }
  function run(){
    fetch('/api/theme').then(function(r){return r.json();}).then(function(j){applyTheme(j&&j.data);}).catch(function(){});
    fetch('/api/seo').then(function(r){return r.json();}).then(function(j){applySeo(j&&j.data);}).catch(function(){});
  }
  if(document.readyState!=='loading'){setTimeout(run,0);}else{document.addEventListener('DOMContentLoaded',function(){setTimeout(run,0);});}
})();

/* ---- NUTYBLISS "Install App" button (PWA) ---- */
(function(){
  var deferred=null;
  var standalone=window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
  if(standalone)return; // already installed
  function makeBtn(){
    if(document.getElementById('nb-install'))return document.getElementById('nb-install');
    var b=document.createElement('button');
    b.id='nb-install';
    b.type='button';
    b.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v11"/><path d="m8 11 4 4 4-4"/><path d="M5 19h14"/></svg><span>Install app</span>';
    b.style.cssText='position:fixed;left:18px;bottom:18px;z-index:9998;display:none;align-items:center;gap:8px;background:#fff;color:#1f2937;border:1px solid #e5e7eb;border-radius:12px;padding:10px 15px;font-family:inherit;font-size:13.5px;font-weight:600;box-shadow:0 8px 24px rgba(17,24,39,.14);cursor:pointer;-webkit-font-smoothing:antialiased';
    document.body.appendChild(b);
    return b;
  }
  window.addEventListener('beforeinstallprompt',function(e){
    e.preventDefault();deferred=e;
    var b=makeBtn();b.style.display='inline-flex';
    b.onclick=function(){ if(!deferred)return; deferred.prompt(); deferred.userChoice.finally(function(){deferred=null;b.style.display='none';}); };
  });
  window.addEventListener('appinstalled',function(){var b=document.getElementById('nb-install');if(b)b.style.display='none';});
  // iOS Safari has no beforeinstallprompt — show a tap-to-install hint button
  var isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)&&!window.MSStream;
  if(isIOS){
    document.addEventListener('DOMContentLoaded',function(){
      var b=makeBtn();b.style.display='inline-flex';
      b.onclick=function(){ alert('To install NUTYBLISS:\n\n1. Tap the Share button (□↑) at the bottom\n2. Scroll down and tap "Add to Home Screen"\n3. Tap "Add"'); };
    });
  }
})();
