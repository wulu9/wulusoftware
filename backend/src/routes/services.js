// Gestão de serviços e preços (em Kz). Montada com requireAuth.
const router = require('express').Router();
const { q } = require('../db');
const ah = require('../lib/async');

const NOTES = ['', 'a partir de', 'por mês', 'por ano', 'por projecto', 'por hora'];

function clean(b) {
  const name = String(b.name || '').trim();
  if (name.length < 2) throw new Error('O nome do serviço é obrigatório.');
  const price = b.price === '' || b.price == null ? null : Math.round(Number(b.price));
  if (price !== null && (!Number.isFinite(price) || price < 0 || price > 2000000000)) throw new Error('Preço inválido.');
  if (!NOTES.includes(b.price_note || '')) throw new Error('Nota de preço inválida.');
  return { name: name.slice(0, 80), description: String(b.description || '').trim().slice(0, 600), price, price_note: b.price_note || '', active: b.active ? 1 : 0, sort_order: parseInt(b.sort_order, 10) || 0 };
}
const bad = (res, e) => res.status(400).json({ error: e.message });
const id = (req) => parseInt(req.params.id, 10) || 0;

router.get('/', ah(async (req, res) => res.json((await q('SELECT id,name,description,price,price_note,active,sort_order FROM services ORDER BY sort_order, id')).rows)));

router.post('/', ah(async (req, res) => {
  let s; try { s = clean(req.body || {}); } catch (e) { return bad(res, e); }
  const r = await q('INSERT INTO services(name,description,price,price_note,active,sort_order) VALUES($1,$2,$3,$4,$5,$6) RETURNING id',
    [s.name, s.description, s.price, s.price_note, s.active, s.sort_order]);
  res.json({ id: r.rows[0].id });
}));

router.put('/:id', ah(async (req, res) => {
  let s; try { s = clean(req.body || {}); } catch (e) { return bad(res, e); }
  const r = await q('UPDATE services SET name=$1,description=$2,price=$3,price_note=$4,active=$5,sort_order=$6,updated_at=now() WHERE id=$7',
    [s.name, s.description, s.price, s.price_note, s.active, s.sort_order, id(req)]);
  r.rowCount ? res.json({ ok: true }) : res.status(404).json({ error: 'Não encontrado' });
}));

router.delete('/:id', ah(async (req, res) => { await q('DELETE FROM services WHERE id=$1', [id(req)]); res.json({ ok: true }); }));

module.exports = router;
