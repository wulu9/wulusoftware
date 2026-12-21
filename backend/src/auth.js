// Palavras-passe (scrypt), sessões assinadas em cookie e protecção de rotas.
const crypto = require('crypto');
const cfg = require('./config');
const { q } = require('./db');

// O segredo das sessões vem de SESSION_SECRET. Se faltar, deriva-se de DATABASE_URL (estável entre
// reinícios), mas o ideal é definir SESSION_SECRET.
let SECRET = cfg.SESSION_SECRET;
if (!SECRET) {
  console.warn('Aviso: defina SESSION_SECRET. A usar um segredo derivado de DATABASE_URL.');
  SECRET = crypto.createHash('sha256').update('wulu:' + cfg.DATABASE_URL).digest('hex');
}
const COOKIE = 'wulu_s';
const WEEK = 7 * 86400;

const hashPass = (p) => { const s = crypto.randomBytes(16).toString('hex'); return s + ':' + crypto.scryptSync(p, s, 64).toString('hex'); };
const checkPass = (p, stored) => {
  const [s, h] = stored.split(':');
  const a = Buffer.from(h, 'hex'), b = crypto.scryptSync(p, s, 64);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

const sign = (d) => {
  const p = Buffer.from(JSON.stringify(d)).toString('base64url');
  return p + '.' + crypto.createHmac('sha256', SECRET).update(p).digest('base64url');
};
const verify = (t) => {
  if (!t) return null;
  const [p, s] = t.split('.');
  if (!p || !s) return null;
  const e = crypto.createHmac('sha256', SECRET).update(p).digest('base64url');
  if (s.length !== e.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(e))) return null;
  try { const d = JSON.parse(Buffer.from(p, 'base64url').toString()); return d.exp > Date.now() ? d : null; } catch (e2) { return null; }
};
const readCookie = (req) => (req.headers.cookie || '').split(';').map(c => c.trim().split('=')).find(c => c[0] === COOKIE)?.[1];

function startSession(req, res, userId) {
  const secure = req.secure || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  res.set('Set-Cookie', `${COOKIE}=${sign({ id: userId, exp: Date.now() + WEEK * 1000 })}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${WEEK}${secure}`);
}
const endSession = (res) => res.set('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);

async function requireAuth(req, res, next) {
  try {
    const d = verify(readCookie(req));
    if (!d) return res.status(401).json({ error: 'Sessão expirada.' });
    const r = await q('SELECT id,username FROM users WHERE id=$1', [d.id]);
    if (!r.rowCount) return res.status(401).json({ error: 'Sessão inválida.' });
    req.user = r.rows[0];
    next();
  } catch (e) { next(e); }
}

// Limite simples de tentativas por IP em memória (ex.: 8 logins em 15 minutos)
function limiter(max, windowMs) {
  const tries = new Map();
  return {
    allowed(key) {
      const now = Date.now();
      const t = (tries.get(key) || []).filter(x => now - x < windowMs);
      tries.set(key, t);
      return t.length < max;
    },
    hit(key) { (tries.get(key) || tries.set(key, []).get(key)).push(Date.now()); },
  };
}
const login = limiter(8, 15 * 60e3);
const loginAllowed = (ip) => login.allowed(ip);
const loginFailed = (ip) => login.hit(ip);

module.exports = { hashPass, checkPass, startSession, endSession, requireAuth, loginAllowed, loginFailed, limiter };
