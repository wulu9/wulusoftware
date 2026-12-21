// Ligação ao Postgres (Neon) e criação das tabelas.
const { Pool } = require('pg');
const cfg = require('./config');

if (!cfg.DATABASE_URL) {
  console.error('Falta a variável DATABASE_URL (endereço da base de dados no Neon).');
  process.exit(1);
}
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(cfg.DATABASE_URL);
const pool = new Pool({
  connectionString: cfg.DATABASE_URL,
  ssl: local ? false : { rejectUnauthorized: true },
  max: 5, idleTimeoutMillis: 10000, connectionTimeoutMillis: 20000,
});
pool.on('error', (e) => console.error('Ligação à base de dados:', e.message)); // o Neon fecha ligações paradas

const q = (text, params) => pool.query(text, params);

async function init() {
  await q(`
CREATE TABLE IF NOT EXISTS users(
  id SERIAL PRIMARY KEY, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS posts(
  id SERIAL PRIMARY KEY, type TEXT NOT NULL DEFAULT 'artigo', title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL, category TEXT DEFAULT '', summary TEXT DEFAULT '', body TEXT DEFAULT '',
  image TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'rascunho',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS services(
  id SERIAL PRIMARY KEY, name TEXT NOT NULL, description TEXT DEFAULT '',
  price INTEGER, price_note TEXT DEFAULT '', active INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS quotes(
  id SERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
  company TEXT DEFAULT '', service TEXT NOT NULL, description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'novo',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now());
`);
}

// Data no formato "AAAA-MM-DD HH:MM:SS" (UTC), como o site e o painel esperam.
const TS = (col) => `to_char(${col} AT TIME ZONE 'UTC','YYYY-MM-DD HH24:MI:SS')`;

module.exports = { q, init, pool, TS };
