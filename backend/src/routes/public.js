// API pública usada pelo site: leitura de publicações e serviços + envio de pedidos de orçamento.
const router = require('express').Router();
const { q, TS } = require('../db');
const cfg = require('../config');
const A = require('../auth');
const ah = require('../lib/async');

const FIELDS = `id,type,title,slug,category,summary,body,image,${TS('created_at')} AS created_at`;

router.use((req, res, next) => {
  if (!cfg.CORS_ORIGIN) return next(); // site e API no mesmo endereço: não precisa de CORS
  res.set({ 'Access-Control-Allow-Origin': cfg.CORS_ORIGIN, 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' });
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

router.get('/posts', ah(async (req, res) => {
  const t = req.query.type;
  const r = await q(`SELECT ${FIELDS} FROM posts WHERE status='publicado' ${t ? 'AND type=$1' : ''} ORDER BY posts.created_at DESC, id DESC`, t ? [String(t)] : []);
  res.json(r.rows);
}));
router.get('/posts/:slug', ah(async (req, res) => {
  const r = await q(`SELECT ${FIELDS} FROM posts WHERE slug=$1 AND status='publicado'`, [req.params.slug]);
  r.rowCount ? res.json(r.rows[0]) : res.status(404).json({ error: 'Não encontrado' });
}));
router.get('/services', ah(async (req, res) => {
  res.json((await q('SELECT id,name,description,price,price_note FROM services WHERE active=1 ORDER BY sort_order, id')).rows);
}));

// Pedido de orçamento feito no formulário do site
const SERVICES = ['Desenvolvimento de software', 'Criação de websites', 'Hospedagem', 'Domínios e e-mails', 'E-commerce',
  'Marketing digital', 'Manutenção e segurança', 'Reparação de computadores', 'Outro'];
const quoteLimit = A.limiter(5, 60 * 60e3); // 5 pedidos por hora por IP

router.post('/quotes', ah(async (req, res) => {
  const b = req.body || {};
  if (String(b.website || '').trim()) return res.json({ ok: true }); // campo-armadilha para robôs: finge sucesso e não guarda
  const name = String(b.name || '').trim(), email = String(b.email || '').trim(), phone = String(b.phone || '').trim();
  const company = String(b.company || '').trim(), service = String(b.service || '').trim(), description = String(b.description || '').trim();
  if (name.length < 3 || name.length > 100) return res.status(400).json({ error: 'Indique o seu nome completo.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 150) return res.status(400).json({ error: 'Indique um e-mail válido.' });
  if (!/^[+0-9()\-\s]{7,30}$/.test(phone)) return res.status(400).json({ error: 'Indique um número de contacto válido.' });
  if (!SERVICES.includes(service)) return res.status(400).json({ error: 'Seleccione o serviço pretendido.' });
  if (description.length < 20 || description.length > 2000) return res.status(400).json({ error: 'Descreva o projecto (entre 20 e 2000 caracteres).' });
  if (!quoteLimit.allowed(req.ip)) return res.status(429).json({ error: 'Já enviou vários pedidos. Tente mais tarde ou contacte-nos por telefone.' });
  quoteLimit.hit(req.ip);
  await q('INSERT INTO quotes(name,email,phone,company,service,description) VALUES($1,$2,$3,$4,$5,$6)', [name, email, phone, company.slice(0, 100), service, description]);
  res.json({ ok: true });
}));

module.exports = router;
