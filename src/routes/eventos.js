// Listar e buscar são livres; o resto só com o token do organizador
const express = require('express');
const supabase = require('../supabase');
const exigirOrganizador = require('../auth');
const { lerId, validarEvento, montarEvento } = require('../validacoes');
const { contarInscritos, contarInscritosPorEvento } = require('../consultas');

const router = express.Router();

// Já devolve as vagas que sobram
router.get('/', async (req, res) => {
  let query = supabase
    .from('eventos')
    .select('*')
    .order('id', { ascending: true });

  // ?data=futuros: só eventos de agora em diante
  if (req.query.data === 'futuros') {
    query = query.gte('data', new Date().toISOString());
  }

  const { data: eventos, error } = await query;
  if (error) return res.status(500).json({ error: error.message });

  const { contagem, error: erroContagem } = await contarInscritosPorEvento();
  if (erroContagem) return res.status(500).json({ error: erroContagem.message });

  // Math.max pra não mostrar vaga negativa
  const resultado = eventos.map((evento) => {
    const totalInscritos = contagem[evento.id] || 0;
    return {
      ...evento,
      vagas_restantes: Math.max(0, evento.vagas - totalInscritos),
    };
  });

  return res.status(200).json(resultado);
});

router.get('/:id/inscritos', exigirOrganizador, async (req, res) => {
  const id = lerId(req);
  if (id === null) return res.status(400).json({ error: 'ID inválido.' });

  const { data: evento, error: erroEvento } = await supabase
    .from('eventos')
    .select('id, titulo, data, local, vagas')
    .eq('id', id)
    .maybeSingle(); // null quando o id não existe, por isso o 404

  if (erroEvento) return res.status(500).json({ error: erroEvento.message });
  if (!evento) return res.status(404).json({ error: 'Evento não encontrado.' });

  const { data: inscritos, error: erroInscritos } = await supabase
    .from('inscricoes')
    // Traz junto os dados do participante de cada inscrição
    .select(`
      id,
      data_inscricao,
      presenca,
      participantes (id, nome, email, curso)
    `)
    .eq('evento_id', id)
    .order('id', { ascending: true });

  if (erroInscritos) return res.status(500).json({ error: erroInscritos.message });

  const totalInscritos = inscritos.length;
  return res.status(200).json({
    evento: {
      ...evento,
      vagas_restantes: Math.max(0, evento.vagas - totalInscritos),
    },
    total_inscritos: totalInscritos,
    inscritos: inscritos,
  });
});

router.get('/:id', async (req, res) => {
  const id = lerId(req);
  if (id === null) return res.status(400).json({ error: 'ID inválido.' });

  const { data: evento, error } = await supabase
    .from('eventos')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!evento) return res.status(404).json({ error: 'Evento não encontrado.' });

  const { count, error: erroContagem } = await contarInscritos(id);
  if (erroContagem) return res.status(500).json({ error: erroContagem.message });

  return res.status(200).json({
    ...evento,
    vagas_restantes: Math.max(0, evento.vagas - count),
  });
});

router.post('/', exigirOrganizador, async (req, res) => {
  const erroValidacao = validarEvento(req.body);
  if (erroValidacao) return res.status(400).json({ error: erroValidacao });

  const { data, error } = await supabase
    .from('eventos')
    .insert([montarEvento(req.body)])
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  return res.status(201).json({ ...data, vagas_restantes: data.vagas });
});

router.put('/:id', exigirOrganizador, async (req, res) => {
  const id = lerId(req);
  if (id === null) return res.status(400).json({ error: 'ID inválido.' });

  const erroValidacao = validarEvento(req.body);
  if (erroValidacao) return res.status(400).json({ error: erroValidacao });

  const evento = montarEvento(req.body);

  // Conta os inscritos antes de salvar: as vagas não podem ficar abaixo disso
  const { count, error: erroContagem } = await contarInscritos(id);
  if (erroContagem) return res.status(500).json({ error: erroContagem.message });

  if (evento.vagas < count) {
    return res.status(409).json({
      error: 'O evento já tem ' + count + ' inscritos. O número de vagas não pode ser menor que isso.',
    });
  }

  const { data, error } = await supabase
    .from('eventos')
    .update(evento)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Evento não encontrado.' });

  return res.status(200).json({
    ...data,
    vagas_restantes: Math.max(0, data.vagas - count),
  });
});

// As inscrições somem junto pelo cascade
router.delete('/:id', exigirOrganizador, async (req, res) => {
  const id = lerId(req);
  if (id === null) return res.status(400).json({ error: 'ID inválido.' });

  // O select devolve o que foi apagado. Se não vier nada, é porque o id não existia
  const { data, error } = await supabase
    .from('eventos')
    .delete()
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Evento não encontrado.' });

  return res.status(204).send();
});

module.exports = router;
