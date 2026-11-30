const express = require('express');
const bcrypt = require('bcryptjs');
const supabase = require('../supabase');

const router = express.Router();

// Login do organizador: se o e-mail existe e a senha confere, devolve o token do .env.
// É a única rota do organizador sem exigirOrganizador, porque é ela que entrega o token
router.post('/', async (req, res) => {
  const { email, senha } = req.body;

  // Busca só pelo e-mail: a senha no banco é um hash bcrypt, não dá para comparar direto
  const { data: organizador, error } = await supabase
    .from('organizadores')
    .select('id, senha')
    .eq('email', email)
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!organizador) return res.status(401).json({ error: 'E-mail ou senha inválidos.' });

  // bcrypt.compare refaz o cálculo do hash com a senha digitada e vê se bate com o do banco
  const senhaCerta = await bcrypt.compare(String(senha), organizador.senha);
  if (!senhaCerta) return res.status(401).json({ error: 'E-mail ou senha inválidos.' });

  return res.status(200).json({ token: process.env.ORGANIZADOR_TOKEN });
});

module.exports = router;
