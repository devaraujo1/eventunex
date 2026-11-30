// Página do aluno: vitrine de eventos, formulário de inscrição e confirmação.
// Usa as funções do comum.js, que é carregado antes deste arquivo

let eventoEscolhido = null; // evento que o aluno escolheu para se inscrever

async function abrirInscricoes() {
  mostrarTela("tela-lista");

  // Só eventos que ainda não aconteceram
  const resultado = await chamarApi("GET", "/eventos?data=futuros");
  const eventos = resultado.dados;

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
  const resultado = await chamarApi("POST", "/participantes", { nome, email, curso });

  if (resultado.ok) {
    return resultado.dados;
  }

  if (resultado.status === 409) {
    const todos = await chamarApi("GET", "/participantes");
    return todos.dados.find((participante) => participante.email === email.toLowerCase());
  }

  throw new Error(resultado.dados.error);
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

    const resultado = await chamarApi("POST", "/inscricoes", {
      evento_id: eventoEscolhido.id,
      participante_id: participante.id,
    });

    // Lotado, encerrado ou já inscrito: a API responde 409 com a mensagem
    if (!resultado.ok) {
      document.getElementById("erro-api").textContent = resultado.dados.error;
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

// Ao abrir a página, já mostra a vitrine
abrirInscricoes();
