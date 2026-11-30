const express = require('express');
const supabase = require('../supabase');

const router = express.Router();

// Confere nome, e-mail e curso. Devolve a mensagem de erro ou null se estiver tudo certo
// (usada no POST e no PUT)
function validarParticipante(body) {
  const { nome, email, curso } = body;

  if (!nome || !email || !curso) {
    return 'Campos obrigatórios: nome, email e curso.';
  }

  // trim() tira os espaços: um nome só com espaços conta como vazio
  if (String(nome).trim() === '' || String(curso).trim() === '') {
    return 'Nome e curso não podem ficar em branco.';
  }

  const emailLimpo = String(email).trim();
  if (!emailLimpo.includes('@')) {
    return 'O campo email deve ser válido.';
  }

  return null;
}

// Listar participantes
router.get('/', async (req, res) => {
  const { data, error } = await supabase
    .from('participantes')
    .select('*')
    .order('id', { ascending: true });

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  return res.status(200).json(data);
});

// Buscar participante por id
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'ID inválido.' });
  }

  const { data, error } = await supabase
    .from('participantes')
    .select('*')
    .eq('id', id)
    .maybeSingle(); // devolve o participante ou null (sem erro) quando o id não existe

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  if (!data) {
    return res.status(404).json({ error: 'Participante não encontrado.' });
  }

  return res.status(200).json(data);
});

// Criar participante
router.post('/', async (req, res) => {
  const erroValidacao = validarParticipante(req.body);
  if (erroValidacao) {
    return res.status(400).json({ error: erroValidacao });
  }

  const payload = {
    nome: String(req.body.nome).trim(),
    email: String(req.body.email).trim().toLowerCase(),
    curso: String(req.body.curso).trim(),
  };

  const { data, error } = await supabase
    .from('participantes')
    .insert([payload])
    .select()
    .single();

  if (error) {
    // 23505 é o código do PostgreSQL para "valor repetido": o e-mail é unique no banco
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Já existe um participante com este e-mail.' });
    }
    return res.status(500).json({ error: error.message });
  }

  return res.status(201).json(data);
});

// Atualizar participante por id
router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'ID inválido.' });
  }

  const erroValidacao = validarParticipante(req.body);
  if (erroValidacao) {
    return res.status(400).json({ error: erroValidacao });
  }

  const payload = {
    nome: String(req.body.nome).trim(),
    email: String(req.body.email).trim().toLowerCase(),
    curso: String(req.body.curso).trim(),
  };

  const { data, error } = await supabase
    .from('participantes')
    .update(payload)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Já existe um participante com este e-mail.' });
    }
    return res.status(500).json({ error: error.message });
  }

  if (!data) {
    return res.status(404).json({ error: 'Participante não encontrado.' });
  }

  return res.status(200).json(data);
});

// Apagar participante por id
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'ID inválido.' });
  }

  const { data, error } = await supabase
    .from('participantes')
    .delete()
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  if (!data) {
    return res.status(404).json({ error: 'Participante não encontrado.' });
  }

  // 204 = deu certo e não há nada para devolver no corpo
  return res.status(204).send();
});

module.exports = router;