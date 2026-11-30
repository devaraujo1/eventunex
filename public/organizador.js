// Organizador: login, sair e o início da página.
// Este arquivo é carregado por último no organizador.html, depois de comum.js,
// checkin.js, gerenciar-eventos.js e gerenciar-inscricoes.js, porque é ele que
// começa a página (chama entrar() ou sair() lá embaixo)

let eventoEmEdicao = null;       // id do evento sendo editado (null = cadastrando um novo)
let participanteEmEdicao = null; // id do participante sendo editado

// O token fica salvo no navegador, então recarregar a página não pede login de novo
document.getElementById("form-login").addEventListener("submit", async function (envio) {
  envio.preventDefault(); // impede a página de recarregar

  const email = document.getElementById("login-email").value.trim();
  const senha = document.getElementById("login-senha").value;

  const resultado = await chamarApi("POST", "/login", { email, senha });
  if (!resultado.ok) {
    document.getElementById("erro-login").textContent = resultado.dados.error;
    return;
  }

  localStorage.setItem("token", resultado.dados.token);
  document.getElementById("form-login").reset();
  document.getElementById("erro-login").textContent = "";
  entrar();
});

function entrar() {
  document.getElementById("menu-organizador").classList.remove("escondido");
  abrirCheckin();
}

function sair() {
  localStorage.removeItem("token");
  document.getElementById("menu-organizador").classList.add("escondido");
  mostrarTela("tela-login");
}

// Preenche um <select> com todos os eventos (usado no check-in e nas inscrições)
async function preencherSelectEventos(idSelect) {
  const resultado = await chamarApi("GET", "/eventos");

  const select = document.getElementById(idSelect);
  const escolhidoAntes = select.value;
  select.innerHTML = "";

  const opcaoVazia = criarElemento("option", "", "Escolha um evento...");
  opcaoVazia.value = "";
  select.appendChild(opcaoVazia);

  for (const evento of resultado.dados) {
    const opcao = criarElemento("option", "", evento.titulo + " (" + formatarData(evento.data) + ")");
    opcao.value = evento.id;
    select.appendChild(opcao);
  }

  select.value = escolhidoAntes;
}

// Ao abrir a página: se já tem token salvo, entra direto; senão mostra o login
if (localStorage.getItem("token")) {
  entrar();
} else {
  sair();
}
