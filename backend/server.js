// Ponto de entrada: node backend/server.js
const cfg = require('./src/config');
const bootstrap = require('./src/bootstrap');

bootstrap().then(() => {
  const server = require('./src/app').listen(cfg.PORT, cfg.HOST, () =>
    console.log('Wulu Software a correr em ' + cfg.HOST + ':' + cfg.PORT + '  (painel: /admin/)'));
  server.on('error', (e) => { console.error('Falha ao arrancar:', e.message); process.exit(1); });

  // Paragem limpa (pm2 restart / stop): termina os pedidos em curso e fecha a base de dados.
  const stop = () => {
    server.close(() => require('./src/db').pool.end().finally(() => process.exit(0)));
    setTimeout(() => process.exit(0), 4000).unref();
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}).catch((e) => { console.error('Falha ao arrancar:', e.message); process.exit(1); });
