const express = require('express');
const supabase = require('../supabase');
const exigirOrganizador = require('../auth');
const { lerId, validarParticipante, montarParticipante } = require('../validacoes');

const router = express.Router();

// Listar participantes
router.get('/', async (req, res) => {
  const { data, error } = await supabase
    .from('participantes')
    .select('*')
    .order('id', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });

  return res.status(200).json(data);
});

// Buscar participante por id
router.get('/:id', async (req, res) => {
  const id = lerId(req);
  if (id === null) return res.status(400).json({ error: 'ID inválido.' });

  const { data, error } = await supabase
    .from('participantes')
    .select('*')
    .eq('id', id)
    .maybeSingle(); // devolve o participante ou null (sem erro) quando o id não existe

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Participante não encontrado.' });

  return res.status(200).json(data);
});

// Criar participante
router.post('/', async (req, res) => {
  const erroValidacao = validarParticipante(req.body);
  if (erroValidacao) return res.status(400).json({ error: erroValidacao });

  const { data, error } = await supabase
    .from('participantes')
    .insert([montarParticipante(req.body)])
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
router.put('/:id', exigirOrganizador, async (req, res) => {
  const id = lerId(req);
  if (id === null) return res.status(400).json({ error: 'ID inválido.' });

  const erroValidacao = validarParticipante(req.body);
  if (erroValidacao) return res.status(400).json({ error: erroValidacao });

  const { data, error } = await supabase
    .from('participantes')
    .update(montarParticipante(req.body))
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Já existe um participante com este e-mail.' });
    }
    return res.status(500).json({ error: error.message });
  }

  if (!data) return res.status(404).json({ error: 'Participante não encontrado.' });

  return res.status(200).json(data);
});

// Apagar participante por id
router.delete('/:id', exigirOrganizador, async (req, res) => {
  const id = lerId(req);
  if (id === null) return res.status(400).json({ error: 'ID inválido.' });

  const { data, error } = await supabase
    .from('participantes')
    .delete()
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Participante não encontrado.' });

  // 204 = deu certo e não há nada para devolver no corpo
  return res.status(204).send();
});

module.exports = router;
