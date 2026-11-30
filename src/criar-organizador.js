// Cadastra um organizador pelo terminal (não tem tela para isso)
// Uso: node src/criar-organizador.js "Nome do Organizador" email@unex.edu.br senha
const bcrypt = require('bcryptjs');
const supabase = require('./supabase');

async function criarOrganizador() {
  const [nome, email, senha] = process.argv.slice(2);

  if (!nome || !email || !senha) {
    console.log('Uso: node src/criar-organizador.js "Nome" email senha');
    return;
  }

  const senhaHash = bcrypt.hashSync(senha, 10);

  const { error } = await supabase
    .from('organizadores')
    .insert([{ nome: nome, email: email.toLowerCase(), senha: senhaHash }]);

  if (error) {
    console.log('Erro ao cadastrar: ' + error.message);
    return;
  }

  console.log('Organizador cadastrado: ' + email);
}

criarOrganizador();
