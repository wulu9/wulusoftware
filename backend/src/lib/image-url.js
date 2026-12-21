// A imagem de capa é um link (https://...). Devolve o link limpo ou '' se não for válido.
module.exports = function cleanImageUrl(v) {
  const s = String(v || '').trim();
  if (!s || s.length > 500) return '';
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch (e) { return ''; }
};
