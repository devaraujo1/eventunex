
// Converte o :id da URL para número. Devolve null se não for um número inteiro
function lerId(req) {
  const id = Number(req.params.id);
  if (Number.isInteger(id)) {
    return id;
  }
  return null;
}

// Devolve a mensagem de erro ou null
function validarEvento(body) {
  const { titulo, data, local, vagas } = body;
  // vagas pode ser 0, por isso não dá pra usar !vagas
  if (!titulo || !data || !local || vagas === undefined || vagas === null) {
    return 'Campos obrigatórios: titulo, data, local e vagas.';
  }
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

// Sem descrição, grava null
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

function validarParticipante(body) {
  const { nome, email, curso } = body;

  if (!nome || !email || !curso) {
    return 'Campos obrigatórios: nome, email e curso.';
  }

  if (String(nome).trim() === '' || String(curso).trim() === '') {
    return 'Nome e curso não podem ficar em branco.';
  }

  const emailLimpo = String(email).trim();
  // Aqui só confere o @, o front já faz uma checagem melhor
  if (!emailLimpo.includes('@')) {
    return 'O campo email deve ser válido.';
  }

  return null;
}

// E-mail em minúsculas pra não duplicar cadastro
function montarParticipante(body) {
  return {
    nome: String(body.nome).trim(),
    email: String(body.email).trim().toLowerCase(),
    curso: String(body.curso).trim(),
  };
}

module.exports = { lerId, validarEvento, montarEvento, validarParticipante, montarParticipante };
