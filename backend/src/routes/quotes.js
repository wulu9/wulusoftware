// Pedidos de orçamento recebidos pelo site. Montada com requireAuth.
const router = require('express').Router();
const { q, TS } = require('../db');
const ah = require('../lib/async');

const STATUS = ['novo', 'contactado', 'concluido'];
const id = (req) => parseInt(req.params.id, 10) || 0;

router.get('/', ah(async (req, res) => {
  res.json((await q(`SELECT id,name,email,phone,company,service,description,status,${TS('created_at')} AS created_at FROM quotes ORDER BY quotes.created_at DESC, id DESC LIMIT 500`)).rows);
}));

router.put('/:id', ah(async (req, res) => {
  const status = String((req.body || {}).status || '');
  if (!STATUS.includes(status)) return res.status(400).json({ error: 'Estado inválido.' });
  const r = await q('UPDATE quotes SET status=$1 WHERE id=$2', [status, id(req)]);
  r.rowCount ? res.json({ ok: true }) : res.status(404).json({ error: 'Não encontrado' });
}));

router.delete('/:id', ah(async (req, res) => { await q('DELETE FROM quotes WHERE id=$1', [id(req)]); res.json({ ok: true }); }));

module.exports = router;
