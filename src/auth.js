// Sem ORGANIZADOR_TOKEN no .env ninguém passa, por isso o !token
function exigirOrganizador(req, res, next) {
  const token = process.env.ORGANIZADOR_TOKEN;

  if (!token || req.headers['x-organizador-token'] !== token) {
    return res.status(401).json({ error: 'Acesso permitido só para o organizador.' });
  }

  next();
}

module.exports = exigirOrganizador;
