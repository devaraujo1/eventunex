const API = "/api";

const TELAS = ["tela-lista", "tela-formulario", "tela-confirmacao", "tela-checkin", "tela-eventos", "tela-gerenciar-inscricoes"];
const TELAS_ORGANIZADOR = ["tela-checkin", "tela-eventos", "tela-gerenciar-inscricoes"];

let eventoEscolhido = null;     // evento que o aluno escolheu para se inscrever
let eventoEmEdicao = null;      // id do evento sendo editado (null = cadastrando um novo)
let participanteEmEdicao = null; // id do participante sendo editado

// ---------- Funções gerais ----------

// Esconde todas as telas e mostra só a que foi pedida.
// O menu do organizador só aparece nas telas dele
function mostrarTela(id) {
  for (const tela of TELAS) {
    document.getElementById(tela).classList.add("escondido");
  }
  document.getElementById(id).classList.remove("escondido");

  const menu = document.getElementById("menu-organizador");
  menu.classList.toggle("escondido", !TELAS_ORGANIZADOR.includes(id));
}

// Cria um elemento já com classe e texto. textContent evita que um título
// vindo do banco seja interpretado como HTML
function criarElemento(tag, classe, texto) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto) elemento.textContent = texto;
  return elemento;
}

function criarBotao(texto, classe, aoClicar) {
  const botao = criarElemento("button", classe, texto);
  botao.type = "button";
  botao.onclick = aoClicar;
  return botao;
}

function formatarData(dataIso) {
  return new Date(dataIso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

// Faz a chamada à API e devolve { ok, dados }. Usado nas telas do organizador
async function chamarApi(metodo, caminho, corpo) {
  const opcoes = { method: metodo, headers: { "Content-Type": "application/json" } };
  if (corpo) opcoes.body = JSON.stringify(corpo);

  const resposta = await fetch(API + caminho, opcoes);

  // 204 (usado nos DELETE) vem sem corpo, então não tem JSON para ler
  if (resposta.status === 204) {
    return { ok: true, dados: null };
  }

  const dados = await resposta.json();
  return { ok: resposta.ok, dados };
}

// Preenche um <select> com todos os eventos (usado no check-in e nas inscrições)
async function preencherSelectEventos(idSelect) {
  const eventos = await (await fetch(API + "/eventos")).json();

  const select = document.getElementById(idSelect);
  const escolhidoAntes = select.value;
  select.innerHTML = "";

  const opcaoVazia = criarElemento("option", "", "Escolha um evento...");
  opcaoVazia.value = "";
  select.appendChild(opcaoVazia);

  for (const evento of eventos) {
    const opcao = criarElemento("option", "", evento.titulo + " (" + formatarData(evento.data) + ")");
    opcao.value = evento.id;
    select.appendChild(opcao);
  }

  select.value = escolhidoAntes;
}

// ---------- Aluno: lista de eventos e inscrição ----------

async function abrirInscricoes() {
  mostrarTela("tela-lista");

  // Só eventos que ainda não aconteceram
  const resposta = await fetch(API + "/eventos?data=futuros");
  const eventos = await resposta.json();

  const lista = document.getElementById("lista-eventos");
  lista.innerHTML = "";

  if (eventos.length === 0) {
    lista.textContent = "Nenhum evento disponível no momento.";
    return;
  }

  for (const evento of eventos) {
    // Textos e classe do cartão mudam se o evento estiver esgotado
    let classeCartao = "cartao";
    let status = "Vagas abertas";
    let textoBotao = "Participar";
    if (evento.vagas_restantes === 0) {
      classeCartao = "cartao lotado";
      status = "Esgotado";
      textoBotao = "Inscrições encerradas";
    }

    const cartao = criarElemento("div", classeCartao);
    cartao.appendChild(criarElemento("span", "status", status));
    cartao.appendChild(criarElemento("h3", "", evento.titulo));
    cartao.appendChild(criarElemento("p", "info", evento.descricao || ""));
    cartao.appendChild(criarElemento("p", "info", formatarData(evento.data) + " · " + evento.local));
    cartao.appendChild(criarElemento("p", "info", evento.vagas_restantes + " de " + evento.vagas + " vagas restantes"));

    const botao = criarBotao(textoBotao, "botao", () => escolherEvento(evento));
    botao.disabled = evento.vagas_restantes === 0;
    cartao.appendChild(botao);

    lista.appendChild(cartao);
  }
}

function escolherEvento(evento) {
  eventoEscolhido = evento;

  const caixa = document.getElementById("evento-escolhido");
  caixa.innerHTML = "";
  caixa.appendChild(criarElemento("strong", "", evento.titulo));
  caixa.appendChild(criarElemento("div", "", formatarData(evento.data) + " · " + evento.local));

  limparErros();
  mostrarTela("tela-formulario");
}

function mostrarErro(campo, mensagem) {
  document.getElementById("erro-" + campo).textContent = mensagem;
  document.getElementById(campo).classList.add("invalido");
}

function limparErros() {
  for (const campo of ["nome", "email", "curso"]) {
    document.getElementById("erro-" + campo).textContent = "";
    document.getElementById(campo).classList.remove("invalido");
  }
  document.getElementById("erro-api").textContent = "";
}

function validar(nome, email, curso) {
  let valido = true;

  if (nome === "") {
    mostrarErro("nome", "Informe o nome completo.");
    valido = false;
  }

  // Confere se tem algo@algo.algo
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    mostrarErro("email", "Digite um e-mail válido.");
    valido = false;
  }

  if (curso === "") {
    mostrarErro("curso", "Informe o curso.");
    valido = false;
  }

  return valido;
}

// Cadastra o participante. Se o e-mail já existe (409), reaproveita o cadastro antigo
async function buscarOuCriarParticipante(nome, email, curso) {
  const resposta = await fetch(API + "/participantes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nome, email, curso }),
  });

  if (resposta.ok) {
    return await resposta.json();
  }

  if (resposta.status === 409) {
    const todos = await (await fetch(API + "/participantes")).json();
    return todos.find((p) => p.email === email.toLowerCase());
  }

  const erro = await resposta.json();
  throw new Error(erro.error);
}

document.getElementById("formulario").addEventListener("submit", async function (envio) {
  envio.preventDefault(); // impede a página de recarregar

  const nome = document.getElementById("nome").value.trim();
  const email = document.getElementById("email").value.trim();
  const curso = document.getElementById("curso").value.trim();

  limparErros();
  if (!validar(nome, email, curso)) return;

  try {
    const participante = await buscarOuCriarParticipante(nome, email, curso);

    const resposta = await fetch(API + "/inscricoes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ evento_id: eventoEscolhido.id, participante_id: participante.id }),
    });
    const inscricao = await resposta.json();

    // Lotado, encerrado ou já inscrito: a API responde 409 com a mensagem
    if (!resposta.ok) {
      document.getElementById("erro-api").textContent = inscricao.error;
      return;
    }

    document.getElementById("resumo").textContent =
      nome + ", você está inscrito(a) em " + eventoEscolhido.titulo + ".";

    document.getElementById("formulario").reset();
    mostrarTela("tela-confirmacao");
  } catch (erro) {
    document.getElementById("erro-api").textContent = erro.message;
  }
});

// ---------- Organizador: check-in ----------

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

  const detalhesDoEvento = await (await fetch(API + "/eventos/" + eventoId + "/inscritos")).json();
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

    const linha = criarElemento("div", classeLinha);

    const texto = criarElemento("div");
    texto.appendChild(criarElemento("strong", "", inscricao.participantes.nome));
    texto.appendChild(criarElemento("div", "info", inscricao.participantes.email + " · " + inscricao.participantes.curso));
    linha.appendChild(texto);

    // Manda o contrário da presença atual: se está presente, desmarca
    linha.appendChild(criarBotao(textoBotao, classeBotao, () => fazerCheckin(inscricao.id, !inscricao.presenca)));

    lista.appendChild(linha);
  }
}

async function fazerCheckin(inscricaoId, presenca) {
  await chamarApi("PATCH", "/inscricoes/" + inscricaoId + "/checkin", { presenca });
  mostrarInscritos();
}

// ---------- Organizador: gerenciar eventos ----------

async function abrirEventos() {
  mostrarTela("tela-eventos");
  limparFormEvento();
  listarEventosParaGerenciar();
}

async function listarEventosParaGerenciar() {
  const eventos = await (await fetch(API + "/eventos")).json();
  const lista = document.getElementById("lista-gerenciar-eventos");
  lista.innerHTML = "";

  for (const evento of eventos) {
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

// Mesmo formulário para cadastrar (POST) e editar (PUT)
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

// ---------- Organizador: gerenciar inscrições ----------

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

  const detalhesDoEvento = await (await fetch(API + "/eventos/" + eventoId + "/inscritos")).json();

  if (detalhesDoEvento.inscritos.length === 0) {
    lista.textContent = "Nenhum inscrito neste evento.";
    return;
  }

  for (const inscricao of detalhesDoEvento.inscritos) {
    const participante = inscricao.participantes;
    const linha = criarElemento("div", "linha");

    const texto = criarElemento("div");
    texto.appendChild(criarElemento("strong", "", participante.nome));
    texto.appendChild(criarElemento("div", "info", participante.email + " · " + participante.curso));
    linha.appendChild(texto);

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
  envio.preventDefault(); // impede a página de recarregar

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

async function cancelarInscricao(inscricaoId, nome) {
  if (!confirm("Cancelar a inscrição de " + nome + "?")) return;

  const resultado = await chamarApi("DELETE", "/inscricoes/" + inscricaoId);
  if (!resultado.ok) {
    document.getElementById("erro-inscricoes").textContent = resultado.dados.error;
    return;
  }

  mostrarInscricoesDoEvento();
}

// Apaga o participante do sistema. Pelo cascade do banco, as inscrições dele
// em todos os eventos também somem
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

abrirInscricoes();
