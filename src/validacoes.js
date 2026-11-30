// Funções que conferem os dados que chegam nas rotas (URL e corpo da requisição)

// Converte o :id da URL para número. Devolve null se não for um número inteiro
function lerId(req) {
  const id = Number(req.params.id);
  if (Number.isInteger(id)) {
    return id;
  }
  return null;
}

// Confere os campos do evento. Devolve a mensagem de erro ou null se estiver tudo certo
// (usada no POST e no PUT de eventos)
function validarEvento(body) {
  const { titulo, data, local, vagas } = body;
  if (!titulo || !data || !local || vagas === undefined || vagas === null) {
    return 'Campos obrigatórios: titulo, data, local e vagas.';
  }
  // trim() tira os espaços: um título só com espaços conta como vazio
  if (String(titulo).trim() === '' || String(local).trim() === '') {
    return 'Título e local não podem ficar em branco.';
  }
  const numeroDeVagas = Number(vagas);
  if (!Number.isInteger(numeroDeVagas) || numeroDeVagas < 0) {
    return 'O campo vagas deve ser um número inteiro maior ou igual a 0.';
  }
  const dataValida = new Date(data);
  if (Number.isNaN(dataValida.getTime())) {
    return 'O campo data deve ser uma data válida.';
  }
  return null;
}

// Monta o objeto do evento que vai para o banco (usado no POST e no PUT).
// A descrição é opcional: se não vier, grava null
function montarEvento(body) {
  let descricao = null;
  if (body.descricao) {
    descricao = body.descricao;
  }

  return {
    titulo: String(body.titulo).trim(),
    descricao: descricao,
    data: body.data,
    local: String(body.local).trim(),
    vagas: Number(body.vagas),
  };
}

// Confere nome, e-mail e curso. Devolve a mensagem de erro ou null se estiver tudo certo
// (usada no POST e no PUT de participantes)
function validarParticipante(body) {
  const { nome, email, curso } = body;

  if (!nome || !email || !curso) {
    return 'Campos obrigatórios: nome, email e curso.';
  }

  // trim() tira os espaços: um nome só com espaços conta como vazio
  if (String(nome).trim() === '' || String(curso).trim() === '') {
    return 'Nome e curso não podem ficar em branco.';
  }

  const emailLimpo = String(email).trim();
  if (!emailLimpo.includes('@')) {
    return 'O campo email deve ser válido.';
  }

  return null;
}

// Monta o objeto do participante que vai para o banco. O e-mail é salvo em minúsculas
function montarParticipante(body) {
  return {
    nome: String(body.nome).trim(),
    email: String(body.email).trim().toLowerCase(),
    curso: String(body.curso).trim(),
  };
}

module.exports = { lerId, validarEvento, montarEvento, validarParticipante, montarParticipante };
