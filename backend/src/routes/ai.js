// Gerador de artigos com IA (Google Gemini). Montada com requireAuth. A chave fica só no servidor.
const router = require('express').Router();
const cfg = require('../config');
const A = require('../auth');
const ah = require('../lib/async');

const limit = A.limiter(15, 60 * 60e3); // 15 gerações por hora por utilizador
const TYPES = { artigo: 'artigo', noticia: 'notícia', actualizacao: 'actualização' };

const SYSTEM = `És redactor da Wulu Software, empresa angolana de software de gestão e facturação, websites e segurança digital para pequenas e médias empresas.
Escreves em português de Angola, com a ortografia anterior ao Acordo Ortográfico (ex.: "actualização", "projecto", "facturação"), tom claro, útil e profissional, para donos de negócios que não são técnicos. Usa Kwanza (Kz) quando falares de valores.
Regras:
- Não inventes estatísticas, leis, datas, nomes, citações nem resultados. Se não tiveres a certeza, escreve de forma geral e sem números.
- Não prometas resultados nem faças afirmações jurídicas ou fiscais categóricas.
- O texto é simples: parágrafos separados por uma linha em branco, sem Markdown, sem listas com símbolos, sem títulos dentro do texto.
- O texto principal tem entre 350 e 600 palavras, com início, desenvolvimento e um fecho prático.
Responde APENAS com um objecto JSON válido, sem texto antes nem depois e sem blocos de código, com estas chaves:
"title" (máx. 120 caracteres), "category" (uma de: Software, Websites, Segurança, Negócios), "summary" (1 a 2 frases, máx. 300 caracteres), "body" (o texto).`;

function parseJson(text) {
  const t = String(text || '').replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('bad');
  return JSON.parse(t.slice(a, b + 1));
}

// Chama um modelo do Gemini. Devolve { status, data }.
async function callGemini(model, prompt) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': cfg.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 8192, responseMimeType: 'application/json' },
    }),
    signal: AbortSignal.timeout(90000),
  });
  return { status: r.status, data: await r.json().catch(() => ({})) };
}

router.post('/article', ah(async (req, res) => {
  if (!cfg.GEMINI_API_KEY) return res.status(503).json({ error: 'A IA ainda não está configurada: falta a variável GEMINI_API_KEY no ficheiro .env.' });
  const body = req.body || {};
  const topic = String(body.topic || '').trim().slice(0, 300);
  const notes = String(body.notes || '').trim().slice(0, 1500);
  const type = TYPES[body.type] || 'artigo';
  if (topic.length < 5) return res.status(400).json({ error: 'Descreva o tema em pelo menos 5 caracteres.' });
  if (!limit.allowed(req.user.id)) return res.status(429).json({ error: 'Limite de gerações por hora atingido. Tente mais tarde.' });
  limit.hit(req.user.id);

  const prompt = `Escreve um texto do tipo "${type}" sobre este tema: ${topic}` + (notes ? `\n\nNotas e pontos a incluir:\n${notes}` : '');
  const models = [cfg.GEMINI_MODEL, cfg.GEMINI_FALLBACK].filter((m, i, a) => m && a.indexOf(m) === i);

  let out = null;
  for (const m of models) {
    try { out = await callGemini(m, prompt); } catch (e) { out = { status: 504, data: {} }; }
    if (out.status === 200 || ![404, 503, 504].includes(out.status)) break; // só tenta o modelo seguinte se este não existir ou estiver indisponível
    console.error('Gemini: modelo', m, 'falhou com', out.status);
  }

  if (out.status !== 200) {
    console.error('Erro da API de IA:', out.status, out.data && out.data.error && out.data.error.message);
    const msg = out.status === 504 ? 'A IA demorou demasiado a responder. Tente de novo.'
      : [400, 401, 403].includes(out.status) ? 'A chave da IA (GEMINI_API_KEY) é inválida ou não tem permissão.'
      : out.status === 429 ? 'Limite gratuito do Gemini atingido. Tente daqui a um minuto.'
      : 'A IA não conseguiu responder. Tente de novo.';
    return res.status(502).json({ error: msg });
  }
  try {
    const cand = (out.data.candidates || [])[0] || {};
    const text = ((cand.content || {}).parts || []).filter(p => !p.thought && p.text).map(p => p.text).join('');
    if (!text) return res.status(502).json({ error: 'A IA não devolveu texto (pode ter bloqueado o tema). Reformule e tente de novo.' });
    const j = parseJson(text);
    res.json({
      title: String(j.title || '').slice(0, 140),
      category: ['Software', 'Websites', 'Segurança', 'Negócios'].includes(j.category) ? j.category : '',
      summary: String(j.summary || '').slice(0, 400),
      body: String(j.body || '').replace(/\r/g, '').replace(/^#+\s*/gm, '').replace(/\*\*/g, '').trim().slice(0, 20000),
    });
  } catch (e) { res.status(502).json({ error: 'A resposta da IA veio incompleta. Tente de novo.' }); }
}));

module.exports = router;
