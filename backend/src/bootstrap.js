// Primeira execução: cria as tabelas, o utilizador administrador e os artigos iniciais.
const crypto = require('crypto');
const fs = require('fs');
const cfg = require('./config');
const { q, init } = require('./db');
const { hashPass } = require('./auth');
const slugify = require('./lib/slug');

module.exports = async function bootstrap() {
  await init();
  if (!(await q('SELECT 1 FROM users LIMIT 1')).rowCount) {
    const user = process.env.ADMIN_USER || 'admin';
    const pass = process.env.ADMIN_PASS || crypto.randomBytes(6).toString('hex');
    await q('INSERT INTO users(username,password) VALUES($1,$2)', [user, hashPass(pass)]);
    console.log('\n=== Utilizador criado ===\n  utilizador: ' + user + (process.env.ADMIN_PASS ? '' : '\n  palavra-passe: ' + pass) + '\n  (altere a palavra-passe no painel, em Conta)\n');
  }
  if (!(await q('SELECT 1 FROM posts LIMIT 1')).rowCount && fs.existsSync(cfg.SEED_FILE)) {
    for (const p of JSON.parse(fs.readFileSync(cfg.SEED_FILE, 'utf8'))) {
      await q("INSERT INTO posts(type,title,slug,category,summary,body,status) VALUES('artigo',$1,$2,$3,$4,$5,'publicado')",
        [p.title, await slugify(p.title), p.category, p.summary, p.body]);
    }
  }
};
