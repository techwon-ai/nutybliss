const express = require('express');
const cookieSession = require('cookie-session');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const apiRoutes = require('./routes/api');
const paymentRoutes = require('./routes/payment');
const app = express();
// Signs the cart cookie. Without SESSION_SECRET it is derived from the private settings, never a value printed in this repo.
const SESSION_KEY = process.env.SESSION_SECRET || require('crypto').createHash('sha256').update(['nutybliss', process.env.SAFEPAY_SECRET, process.env.ADMIN_PASSWORD, process.env.DATABASE_URL].join('|')).digest('hex');
const PORT = process.env.PORT || 3000;
app.use(cors({ origin: true, credentials: true }));
app.use(bodyParser.json({ verify: (req, _res, buf) => { req.rawBody = buf; } }));
app.use(bodyParser.urlencoded({ extended: true }));
app.set('trust proxy', 1);
app.use(cookieSession({
  name: 'nutybliss_sess',
  keys: [SESSION_KEY],
  maxAge: 7 * 24 * 60 * 60 * 1000,
  httpOnly: true, sameSite: 'lax', secure: Boolean(process.env.VERCEL)
}));
// The CDN keeps every static file until the next deployment, so visitors rarely wait for this server.
// Film frames and fonts never change under the same name, so browsers keep those for a year.
app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders: (res, file) => {
    const forever = /[\\/](film|fonts)[\\/]/.test(file), picture = /\.(webp|png|jpg|ico)$/.test(file);
    res.setHeader('Cache-Control', forever ? 'public, max-age=31536000, s-maxage=31536000, immutable' : picture ? 'public, max-age=86400, s-maxage=31536000' : 'public, max-age=0, s-maxage=31536000, must-revalidate');
  }
}));
app.use('/api/payment', paymentRoutes);
app.use('/api', apiRoutes);
app.get('*', (req, res) => { res.sendFile(path.join(__dirname, 'public', 'index.html')); });
app.listen(PORT, () => { console.log(`\n🥜 NUTYBLISS server running at http://localhost:${PORT}\n`); });
module.exports = app;
