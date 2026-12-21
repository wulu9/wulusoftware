// Monta a aplicação Express: API pública, API do painel e ficheiros estáticos.
const fs = require('fs');
const path = require('path');
const express = require('express');
const cfg = require('./config');
const { requireAuth } = require('./auth');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // atrás do Nginx: IP real do visitante e cookie Secure
app.use(express.json({ limit: '300kb' }));
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin' });
  next();
});

// Verificação de saúde (para monitorização).
app.get('/health', (req, res) => res.json({ ok: true }));

// API
app.use('/api', require('./routes/public'));
app.use('/admin-api', require('./routes/session'));
app.use('/admin-api/posts', requireAuth, require('./routes/posts'));
app.use('/admin-api/services', requireAuth, require('./routes/services'));
app.use('/admin-api/quotes', requireAuth, require('./routes/quotes'));
app.use('/admin-api/ai', requireAuth, require('./routes/ai'));

// SEO: troca o endereço antigo do site pelo SITE_URL (se estiver definido).
if (cfg.SITE_URL) {
  const pages = { '/': 'index.html', '/index.html': 'index.html', '/robots.txt': 'robots.txt', '/sitemap.xml': 'sitemap.xml' };
  app.get(Object.keys(pages), (req, res, next) => {
    fs.readFile(path.join(cfg.SITE_DIR, pages[req.path]), 'utf8', (err, text) => {
      if (err) return next(err);
      res.type(path.extname(pages[req.path])).send(text.split('https://wulucomercial.netlify.app').join(cfg.SITE_URL));
    });
  });
}

// Ficheiros
app.use('/admin', express.static(cfg.ADMIN_DIR));
app.use(express.static(cfg.SITE_DIR, { extensions: ['html'] }));

// Erros em JSON
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err.status !== 413 && err.type !== 'entity.parse.failed') console.error(err);
  res.status(err.status || 500).json({ error: err.status === 413 ? 'Pedido demasiado grande.' : err.type === 'entity.parse.failed' ? 'Pedido inválido.' : 'Erro no servidor.' });
});

module.exports = app;
