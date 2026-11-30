// Só deixa a requisição seguir se o header x-organizador-token for igual ao token do .env.
// O !token impede que tudo seja liberado caso ORGANIZADOR_TOKEN não esteja configurado
function exigirOrganizador(req, res, next) {
  const token = process.env.ORGANIZADOR_TOKEN;

  if (!token || req.headers['x-organizador-token'] !== token) {
    return res.status(401).json({ error: 'Acesso permitido só para o organizador.' });
  }

  next();
}

module.exports = exigirOrganizador;
