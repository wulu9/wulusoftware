// Express 4 não apanha erros de funções async: este invólucro encaminha-os para o tratador de erros.
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
