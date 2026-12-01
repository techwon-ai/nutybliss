# iCatch — CCTV & surveillance website

Node/Express site: products catalogue, quote basket, quote / site-survey form, solutions, installation and FAQ pages.

```bash
npm install
npm start          # http://localhost:3000
```

## Before launch
- Edit contact details in `public/js/main.js` (`SITE` object). They are placeholders.
- Replace the catalogue, prices and specs in `data/products.js` and the warranty terms in `data/faq.js`. They are placeholders too.
- Quote requests and newsletter emails are kept **in memory only** (`routes/api.js`) and are lost on restart. Wire `/api/quote` to email, WhatsApp or a database.
- Set the `SESSION_SECRET` env var in production.
