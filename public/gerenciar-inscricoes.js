// Inscritos de um evento: editar participante, cancelar inscrição e excluir participante

async function abrirGerenciarInscricoes() {
  mostrarTela("tela-gerenciar-inscricoes");
  fecharFormParticipante();
  await preencherSelectEventos("select-inscricoes");
  mostrarInscricoesDoEvento();
}

async function mostrarInscricoesDoEvento() {
  const eventoId = document.getElementById("select-inscricoes").value;
  const lista = document.getElementById("lista-gerenciar-inscricoes");
  lista.innerHTML = "";
  document.getElementById("erro-inscricoes").textContent = "";

  if (!eventoId) return;

  const resultado = await chamarApi("GET", "/eventos/" + eventoId + "/inscritos");
  if (!resultado.ok) return;
  const detalhesDoEvento = resultado.dados;

  if (detalhesDoEvento.inscritos.length === 0) {
    lista.textContent = "Nenhum inscrito neste evento.";
    return;
  }

  for (const inscricao of detalhesDoEvento.inscritos) {
    const participante = inscricao.participantes;
    const linha = criarLinhaParticipante(participante, "linha");

    const botoes = criarElemento("div", "grupo-botoes");
    botoes.appendChild(criarBotao("Editar", "botao", () => editarParticipante(participante)));
    botoes.appendChild(criarBotao("Cancelar inscrição", "botao botao-vermelho", () => cancelarInscricao(inscricao.id, participante.nome)));
    botoes.appendChild(criarBotao("Excluir participante", "botao botao-vermelho", () => excluirParticipante(participante)));
    linha.appendChild(botoes);

    lista.appendChild(linha);
  }
}

function editarParticipante(participante) {
  participanteEmEdicao = participante.id;
  document.getElementById("participante-nome").value = participante.nome;
  document.getElementById("participante-email").value = participante.email;
  document.getElementById("participante-curso").value = participante.curso;
  document.getElementById("erro-participante").textContent = "";
  document.getElementById("form-participante").classList.remove("escondido");
  window.scrollTo(0, 0);
}

function fecharFormParticipante() {
  participanteEmEdicao = null;
  document.getElementById("form-participante").classList.add("escondido");
}

document.getElementById("form-participante").addEventListener("submit", async function (envio) {
  envio.preventDefault();

  const participante = {
    nome: document.getElementById("participante-nome").value.trim(),
    email: document.getElementById("participante-email").value.trim(),
    curso: document.getElementById("participante-curso").value.trim(),
  };

  // Se o e-mail já for de outro participante, a API responde 409
  const resultado = await chamarApi("PUT", "/participantes/" + participanteEmEdicao, participante);
  if (!resultado.ok) {
    document.getElementById("erro-participante").textContent = resultado.dados.error;
    return;
  }

  fecharFormParticipante();
  mostrarInscricoesDoEvento();
});

// Remove só a inscrição neste evento; o participante continua cadastrado
async function cancelarInscricao(inscricaoId, nome) {
  if (!confirm("Cancelar a inscrição de " + nome + "?")) return;

  const resultado = await chamarApi("DELETE", "/inscricoes/" + inscricaoId);
  if (!resultado.ok) {
    document.getElementById("erro-inscricoes").textContent = resultado.dados.error;
    return;
  }

  mostrarInscricoesDoEvento();
}

// Pelo cascade, apagar o participante apaga as inscrições dele também
async function excluirParticipante(participante) {
  if (!confirm("Excluir " + participante.nome + "? As inscrições dele em todos os eventos também serão apagadas.")) return;

  const resultado = await chamarApi("DELETE", "/participantes/" + participante.id);
  if (!resultado.ok) {
    document.getElementById("erro-inscricoes").textContent = resultado.dados.error;
    return;
  }

  fecharFormParticipante();
  mostrarInscricoesDoEvento();
}
