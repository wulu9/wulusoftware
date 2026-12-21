const { q } = require('../db');

// "Título de Exemplo!" -> "titulo-de-exemplo" (único na tabela posts)
module.exports = async function slugify(title) {
  const base = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || 'publicacao';
  let s = base, i = 2;
  while ((await q('SELECT 1 FROM posts WHERE slug=$1', [s])).rowCount) s = base + '-' + i++;
  return s;
};
