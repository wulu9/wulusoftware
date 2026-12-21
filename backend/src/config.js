// Configuração central: variáveis de ambiente.
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve(__dirname, '..', '..');

// Lê o ficheiro .env (se existir) sem dependências. Variáveis já definidas no sistema têm prioridade.
const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

module.exports = {
  ROOT,
  PORT: process.env.PORT || 3000,
  HOST: process.env.HOST || '0.0.0.0',                   // 127.0.0.1 quando há Nginx à frente
  SITE_URL: (process.env.SITE_URL || '').replace(/\/+$/, ''), // endereço público (SEO), ex.: https://seudominio.ao
  CORS_ORIGIN: process.env.CORS_ORIGIN || '',            // só se o site estiver noutro domínio
  DATABASE_URL: process.env.DATABASE_URL || '',          // Postgres (Neon ou na própria VPS)
  SESSION_SECRET: process.env.SESSION_SECRET || '',      // assina o cookie de sessão
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',       // gerador de artigos com IA (opcional)
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-4-hydrogen',
  GEMINI_FALLBACK: process.env.GEMINI_FALLBACK || 'gemini-3.6-flash', // usado se o modelo principal não existir ou estiver sobrecarregado
  SITE_DIR: path.join(ROOT, 'frontend', 'site'),
  ADMIN_DIR: path.join(ROOT, 'frontend', 'admin'),
  SEED_FILE: path.join(__dirname, 'seed.json'),
};
