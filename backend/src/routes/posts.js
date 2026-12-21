// Gestão de publicações (artigos, notícias, actualizações). Montada com requireAuth.
const router = require('express').Router();
const { q, TS } = require('../db');
const slugify = require('../lib/slug');
const cleanImageUrl = require('../lib/image-url');
const ah = require('../lib/async');

const TYPES = ['artigo', 'noticia', 'actualizacao'];
const STATUS = ['rascunho', 'publicado'];

function clean(b) {
  const title = String(b.title || '').trim();
  if (title.length < 3) throw new Error('O título precisa de pelo menos 3 caracteres.');
  if (!TYPES.includes(b.type)) throw new Error('Tipo inválido.');
  if (!STATUS.includes(b.status)) throw new Error('Estado inválido.');
  const raw = String(b.image || '').trim();
  const image = cleanImageUrl(raw);
  if (raw && !image) throw new Error('O link da imagem tem de começar por https://');
  return {
    title: title.slice(0, 140), type: b.type, status: b.status,
    category: String(b.category || '').trim().slice(0, 40),
    summary: String(b.summary || '').trim().slice(0, 400),
    body: String(b.body || '').slice(0, 20000),
    image,
  };
}
const bad = (res, e) => res.status(400).json({ error: e.message });

router.get('/', ah(async (req, res) => {
  res.json((await q(`SELECT id,type,title,slug,category,status,${TS('created_at')} AS created_at,${TS('updated_at')} AS updated_at FROM posts ORDER BY posts.created_at DESC, id DESC`)).rows);
}));

router.get('/:id', ah(async (req, res) => {
  const r = await q('SELECT id,type,title,slug,category,summary,body,image,status FROM posts WHERE id=$1', [parseInt(req.params.id, 10) || 0]);
  r.rowCount ? res.json(r.rows[0]) : res.status(404).json({ error: 'Não encontrado' });
}));

router.post('/', ah(async (req, res) => {
  let p; try { p = clean(req.body || {}); } catch (e) { return bad(res, e); }
  const r = await q('INSERT INTO posts(type,title,slug,category,summary,body,status,image) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id',
    [p.type, p.title, await slugify(p.title), p.category, p.summary, p.body, p.status, p.image]);
  res.json({ id: r.rows[0].id });
}));

router.put('/:id', ah(async (req, res) => {
  let p; try { p = clean(req.body || {}); } catch (e) { return bad(res, e); }
  const r = await q('UPDATE posts SET type=$1,title=$2,category=$3,summary=$4,body=$5,status=$6,image=$7,updated_at=now() WHERE id=$8',
    [p.type, p.title, p.category, p.summary, p.body, p.status, p.image, parseInt(req.params.id, 10) || 0]);
  r.rowCount ? res.json({ ok: true }) : res.status(404).json({ error: 'Não encontrado' });
}));

router.delete('/:id', ah(async (req, res) => {
  await q('DELETE FROM posts WHERE id=$1', [parseInt(req.params.id, 10) || 0]);
  res.json({ ok: true });
}));

module.exports = router;
