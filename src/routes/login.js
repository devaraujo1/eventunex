const express = require('express');
const bcrypt = require('bcryptjs');
const supabase = require('../supabase');

const router = express.Router();

router.post('/', async (req, res) => {
  const { email, senha } = req.body;

  // A senha no banco é hash, então busca pelo e-mail e compara com bcrypt
  const { data: organizador, error } = await supabase
    .from('organizadores')
    .select('id, senha')
    .eq('email', String(email).trim().toLowerCase())
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  // Mesma mensagem nos dois casos, pra não revelar quais e-mails existem
  if (!organizador) return res.status(401).json({ error: 'E-mail ou senha inválidos.' });

  const senhaCerta = await bcrypt.compare(String(senha), organizador.senha);
  if (!senhaCerta) return res.status(401).json({ error: 'E-mail ou senha inválidos.' });

  return res.status(200).json({ token: process.env.ORGANIZADOR_TOKEN });
});

module.exports = router;
