// Login, sair e início da página. Carrega por último porque é ele que começa tudo

let eventoEmEdicao = null;       // id do evento sendo editado (null = cadastrando um novo)
let participanteEmEdicao = null; // id do participante sendo editado

// O token fica salvo no navegador, então recarregar a página não pede login de novo
document.getElementById("form-login").addEventListener("submit", async function (envio) {
  envio.preventDefault();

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

// Usado no check-in e nas inscrições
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
