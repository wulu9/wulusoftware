// PM2: pm2 startOrReload ecosystem.config.js
module.exports = {
  apps: [{
    name: 'wulu',
    script: 'backend/server.js',
    cwd: __dirname,
    instances: 1,            // manter em 1: os limites de tentativas ficam em memória
    exec_mode: 'fork',
    autorestart: true,
    restart_delay: 3000,
    max_restarts: 10,
    max_memory_restart: '300M',
    time: true,              // data e hora nos logs
    env: { NODE_ENV: 'production' },
  }],
};
