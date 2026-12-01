# iCatch range — Surveillance Systems

Static site for the iCatch CCTV range sold and installed by Surveillance Systems (Karachi). Main all-brands site: https://sscctv.net.

- Pure static HTML/CSS/JS. No build step, no server. Deploys to Vercel as-is (`vercel.json` enables clean URLs).
- **Product data:** `js/data.js` (models, specs, FAQ). Models and photos come from sscctv.net.
- **Contact details:** the `SITE` object in `js/main.js`.
- **Leads:** the quote form opens WhatsApp (923000422824) with the request pre-filled, or email as a fallback. Nothing is stored on a server, so nothing can be lost.
- **No prices on purpose:** every "Get price" button opens WhatsApp.

Local preview: run any static server from this folder that supports clean URLs, e.g. `npx serve .`
