const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
// The page loads fonts from Google Fonts. 'upgrade-insecure-requests' is switched off so the
// app also works over plain http://localhost (docker compose); hosting adds https itself.
app.use(helmet({ contentSecurityPolicy: { useDefaults: true, directives: { 'upgrade-insecure-requests': null } } }));
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

const { currencyList } = require('./utils/money');
app.get('/api/currencies', (req, res) => res.json(currencyList())); // public list for the settings dropdown
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/subscriptions', require('./routes/subscriptionRoutes'));
app.use('/api/budget', require('./routes/budgetRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));

// In production the same server also delivers the built React client (one container, one address).
// Folder search: CLIENT_DIST, server/public (Docker image), client/dist (local build).
const clientDir = [process.env.CLIENT_DIST, path.join(__dirname, '../public'), path.join(__dirname, '../../client/dist')]
  .filter(Boolean)
  .find((dir) => fs.existsSync(path.join(dir, 'index.html')));
if (clientDir) {
  app.use(express.static(clientDir));
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(clientDir, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
