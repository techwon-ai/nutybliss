const express = require('express');
const cookieSession = require('cookie-session');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const apiRoutes = require('./routes/api');
const paymentRoutes = require('./routes/payment');
const app = express();
const PORT = process.env.PORT || 3000;
app.use(cors({ origin: true, credentials: true }));
app.use(bodyParser.json({ verify: (req, _res, buf) => { req.rawBody = buf; } }));
app.use(bodyParser.urlencoded({ extended: true }));
app.set('trust proxy', 1);
app.use(cookieSession({
  name: 'nutybliss_sess',
  keys: [process.env.SESSION_SECRET || 'nutybliss-peanut-joy-2024'],
  maxAge: 7 * 24 * 60 * 60 * 1000,
  httpOnly: true, sameSite: 'lax', secure: Boolean(process.env.VERCEL)
}));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api/payment', paymentRoutes);
app.use('/api', apiRoutes);
app.get('*', (req, res) => { res.sendFile(path.join(__dirname, 'public', 'index.html')); });
app.listen(PORT, () => { console.log(`\n🥜 NUTYBLISS server running at http://localhost:${PORT}\n`); });
