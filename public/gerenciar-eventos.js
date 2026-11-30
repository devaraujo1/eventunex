// Organizador: cadastrar, editar e excluir eventos.
// A variável eventoEmEdicao fica no organizador.js e só é usada dentro das funções

async function abrirEventos() {
  mostrarTela("tela-eventos");
  limparFormEvento();
  listarEventosParaGerenciar();
}

async function listarEventosParaGerenciar() {
  const resultado = await chamarApi("GET", "/eventos");
  const lista = document.getElementById("lista-gerenciar-eventos");
  lista.innerHTML = "";

  for (const evento of resultado.dados) {
    const linha = criarElemento("div", "linha");

    const texto = criarElemento("div");
    texto.appendChild(criarElemento("strong", "", evento.titulo));
    texto.appendChild(criarElemento("div", "info",
      formatarData(evento.data) + " · " + evento.local + " · " + evento.vagas_restantes + "/" + evento.vagas + " vagas"));
    linha.appendChild(texto);

    const botoes = criarElemento("div", "grupo-botoes");
    botoes.appendChild(criarBotao("Editar", "botao", () => editarEvento(evento)));
    botoes.appendChild(criarBotao("Excluir", "botao botao-vermelho", () => excluirEvento(evento)));
    linha.appendChild(botoes);

    lista.appendChild(linha);
  }
}

// O input datetime-local usa o formato "2026-12-10T19:00" no horário local,
// então desconto o fuso antes de cortar a data ISO
function paraInputData(dataIso) {
  const data = new Date(dataIso);
  data.setMinutes(data.getMinutes() - data.getTimezoneOffset());
  return data.toISOString().slice(0, 16);
}

// Coloca os dados do evento no formulário para editar
function editarEvento(evento) {
  eventoEmEdicao = evento.id;
  document.getElementById("titulo-form-evento").textContent = "Editar evento";
  document.getElementById("evento-titulo").value = evento.titulo;
  document.getElementById("evento-descricao").value = evento.descricao || "";
  document.getElementById("evento-data").value = paraInputData(evento.data);
  document.getElementById("evento-local").value = evento.local;
  document.getElementById("evento-vagas").value = evento.vagas;
  document.getElementById("erro-evento").textContent = "";
  window.scrollTo(0, 0);
}

function limparFormEvento() {
  eventoEmEdicao = null;
  document.getElementById("form-evento").reset();
  document.getElementById("titulo-form-evento").textContent = "Novo evento";
  document.getElementById("erro-evento").textContent = "";
}

// Mesmo formulário para cadastrar (POST) e editar (PUT).
// Aqui só registra o evento de envio; o código de dentro roda quando o usuário clica em salvar
document.getElementById("form-evento").addEventListener("submit", async function (envio) {
  envio.preventDefault(); // impede a página de recarregar

  // Converte o horário local digitado para ISO, para o banco guardar com fuso.
  // Se o campo estiver vazio, manda vazio e a API responde 400
  let data = "";
  const dataDigitada = document.getElementById("evento-data").value;
  if (dataDigitada !== "") {
    data = new Date(dataDigitada).toISOString();
  }

  const evento = {
    titulo: document.getElementById("evento-titulo").value.trim(),
    descricao: document.getElementById("evento-descricao").value.trim(),
    data: data,
    local: document.getElementById("evento-local").value.trim(),
    vagas: document.getElementById("evento-vagas").value,
  };

  let resultado;
  if (eventoEmEdicao) {
    resultado = await chamarApi("PUT", "/eventos/" + eventoEmEdicao, evento);
  } else {
    resultado = await chamarApi("POST", "/eventos", evento);
  }

  if (!resultado.ok) {
    document.getElementById("erro-evento").textContent = resultado.dados.error;
    return;
  }

  limparFormEvento();
  listarEventosParaGerenciar();
});

async function excluirEvento(evento) {
  if (!confirm("Excluir o evento \"" + evento.titulo + "\"? As inscrições dele também serão apagadas.")) return;

  const resultado = await chamarApi("DELETE", "/eventos/" + evento.id);
  if (!resultado.ok) {
    document.getElementById("erro-evento").textContent = resultado.dados.error;
    return;
  }

  listarEventosParaGerenciar();
}
