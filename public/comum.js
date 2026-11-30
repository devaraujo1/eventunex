// Funções usadas pelas duas páginas, por isso este arquivo carrega primeiro
const API = "/api";

function mostrarTela(id) {
  for (const tela of document.querySelectorAll("main > section")) {
    tela.classList.add("escondido");
  }
  document.getElementById(id).classList.remove("escondido");
}

// textContent pra não interpretar como HTML o que vem do banco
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

// Usada no check-in e nas inscrições
function criarLinhaParticipante(participante, classeLinha) {
  const linha = criarElemento("div", classeLinha);

  const texto = criarElemento("div");
  texto.appendChild(criarElemento("strong", "", participante.nome));
  texto.appendChild(criarElemento("div", "info", participante.email + " · " + participante.curso));
  linha.appendChild(texto);

  return linha;
}

// Toda chamada à API passa por aqui. Devolve { ok, status, dados }
async function chamarApi(metodo, caminho, corpo) {
  const opcoes = { method: metodo, headers: { "Content-Type": "application/json" } };
  if (corpo) opcoes.body = JSON.stringify(corpo);

  const token = localStorage.getItem("token");
  if (token) opcoes.headers["x-organizador-token"] = token;

  const resposta = await fetch(API + caminho, opcoes);

  // 401: token errado ou apagado. Limpa e recarrega, voltando para o login
  if (resposta.status === 401 && caminho !== "/login") {
    localStorage.removeItem("token");
    location.reload();
  }

  // 204 (usado nos DELETE) vem sem corpo, então não tem JSON para ler
  if (resposta.status === 204) {
    return { ok: true, status: 204, dados: null };
  }

  const dados = await resposta.json();
  return { ok: resposta.ok, status: resposta.status, dados };
}
