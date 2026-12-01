# iCatch website

Static website for iCatch security cameras and recorders. The layout follows a manufacturer-site structure (hero carousel, products mega-menu, categories, solutions, where to buy).

- Pure static HTML/CSS/JS. No build step, no server. Deploys to Vercel as-is (`vercel.json` enables clean URLs).
- **Products and FAQ:** `js/data.js`.
- **Contact details:** the `SITE` object in `js/main.js`. **These are placeholders: replace them before launch.**
- **Enquiries:** the Where to Buy form (customer or dealer mode) opens WhatsApp with the message pre-filled, or email as a fallback. Nothing is stored on a server.
- **Before launch:** confirm every model, spec and photo against iCatch's official datasheets, and confirm the dealer-network wording matches how iCatch actually sells.

Local preview: run any static server from this folder that supports clean URLs, e.g. `npx serve .`
