// Login, logout e conta do administrador.
const router = require('express').Router();
const { q } = require('../db');
const A = require('../auth');
const ah = require('../lib/async');

router.post('/login', ah(async (req, res) => {
  if (!A.loginAllowed(req.ip)) return res.status(429).json({ error: 'Demasiadas tentativas. Tente daqui a 15 minutos.' });
  const { username = '', password = '' } = req.body || {};
  const r = await q('SELECT * FROM users WHERE username=$1', [String(username)]);
  const u = r.rows[0];
  if (!u || !A.checkPass(String(password), u.password)) { A.loginFailed(req.ip); return res.status(401).json({ error: 'Utilizador ou palavra-passe incorrectos.' }); }
  A.startSession(req, res, u.id);
  res.json({ ok: true, username: u.username });
}));
router.post('/logout', (req, res) => { A.endSession(res); res.json({ ok: true }); });

router.get('/me', A.requireAuth, (req, res) => res.json(req.user));
router.post('/password', A.requireAuth, ah(async (req, res) => {
  const { current = '', next = '' } = req.body || {};
  const u = (await q('SELECT * FROM users WHERE id=$1', [req.user.id])).rows[0];
  if (!A.checkPass(String(current), u.password)) return res.status(400).json({ error: 'Palavra-passe actual incorrecta.' });
  if (String(next).length < 8) return res.status(400).json({ error: 'A nova palavra-passe precisa de pelo menos 8 caracteres.' });
  await q('UPDATE users SET password=$1 WHERE id=$2', [A.hashPass(String(next)), u.id]);
  res.json({ ok: true });
}));

module.exports = router;
