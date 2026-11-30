const express = require('express');
const supabase = require('../supabase');
const exigirOrganizador = require('../auth');
const { lerId, validarEvento, montarEvento } = require('../validacoes');
const { contarInscritos, contarInscritosPorEvento } = require('../consultas');

const router = express.Router();

// Listar eventos
router.get('/', async (req, res) => {
  let query = supabase
    .from('eventos')
    .select('*')
    .order('id', { ascending: true });

  // ?data=futuros: gte = "maior ou igual", então só vêm eventos de agora em diante
  if (req.query.data === 'futuros') {
    query = query.gte('data', new Date().toISOString());
  }

  const { data: eventos, error } = await query;
  if (error) return res.status(500).json({ error: error.message });

  const { contagem, error: erroContagem } = await contarInscritosPorEvento();
  if (erroContagem) return res.status(500).json({ error: erroContagem.message });

  // Vagas restantes = vagas do evento - inscritos. Math.max evita número negativo
  const resultado = eventos.map((evento) => {
    const totalInscritos = contagem[evento.id] || 0;
    return {
      ...evento,
      vagas_restantes: Math.max(0, evento.vagas - totalInscritos),
    };
  });

  return res.status(200).json(resultado);
});

// Listar inscritos de um evento específico
router.get('/:id/inscritos', exigirOrganizador, async (req, res) => {
  const id = lerId(req);
  if (id === null) return res.status(400).json({ error: 'ID inválido.' });

  const { data: evento, error: erroEvento } = await supabase
    .from('eventos')
    .select('id, titulo, data, local, vagas')
    .eq('id', id)
    .maybeSingle(); // devolve o registro ou null (sem erro) quando o id não existe, por isso dá para responder 404

  if (erroEvento) return res.status(500).json({ error: erroEvento.message });
  if (!evento) return res.status(404).json({ error: 'Evento não encontrado.' });

  const { data: inscritos, error: erroInscritos } = await supabase
    .from('inscricoes')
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

// Buscar evento por ID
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

// Criar evento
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

// Atualizar evento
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

// Remover evento
router.delete('/:id', exigirOrganizador, async (req, res) => {
  const id = lerId(req);
  if (id === null) return res.status(400).json({ error: 'ID inválido.' });

  const { data, error } = await supabase
    .from('eventos')
    .delete()
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Evento não encontrado.' });

  // 204 = deu certo e não há nada para devolver no corpo
  return res.status(204).send();
});

module.exports = router;
