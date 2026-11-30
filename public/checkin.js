// Organizador: lista de presença (check-in) de um evento.
// Só tem funções: quem chama abrirCheckin() é o organizador.js, carregado depois

async function abrirCheckin() {
  mostrarTela("tela-checkin");
  await preencherSelectEventos("select-checkin");
  mostrarInscritos();
}

async function mostrarInscritos() {
  const eventoId = document.getElementById("select-checkin").value;
  const lista = document.getElementById("lista-inscritos");
  const resumo = document.getElementById("resumo-checkin");
  lista.innerHTML = "";
  resumo.textContent = "";

  if (!eventoId) return;

  const resultado = await chamarApi("GET", "/eventos/" + eventoId + "/inscritos");
  if (!resultado.ok) return;
  const detalhesDoEvento = resultado.dados;
  const presentes = detalhesDoEvento.inscritos.filter((inscricao) => inscricao.presenca).length;

  resumo.textContent =
    detalhesDoEvento.total_inscritos + " inscritos · " + presentes + " presentes · " +
    detalhesDoEvento.evento.vagas_restantes + " vagas restantes";

  if (detalhesDoEvento.inscritos.length === 0) {
    lista.textContent = "Nenhum inscrito neste evento.";
    return;
  }

  for (const inscricao of detalhesDoEvento.inscritos) {
    // Quem já está presente ganha a borda verde e o botão de desfazer
    let classeLinha = "linha";
    let textoBotao = "Check-in";
    let classeBotao = "botao";
    if (inscricao.presenca) {
      classeLinha = "linha presente";
      textoBotao = "Desfazer";
      classeBotao = "botao botao-cinza";
    }

    const linha = criarLinhaParticipante(inscricao.participantes, classeLinha);

    // Manda o contrário da presença atual: se está presente, desmarca
    linha.appendChild(criarBotao(textoBotao, classeBotao, () => fazerCheckin(inscricao.id, !inscricao.presenca)));

    lista.appendChild(linha);
  }
}

async function fazerCheckin(inscricaoId, presenca) {
  await chamarApi("PATCH", "/inscricoes/" + inscricaoId + "/checkin", { presenca });
  mostrarInscritos();
}
