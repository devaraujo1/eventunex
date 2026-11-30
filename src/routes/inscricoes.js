// O aluno se inscreve sem login; check-in e cancelar são só do organizador
const express = require('express');
const supabase = require('../supabase');
const exigirOrganizador = require('../auth');
const { lerId } = require('../validacoes');
const { contarInscritos } = require('../consultas');

const router = express.Router();

router.post('/', async (req, res) => {
  const eventoId = Number(req.body.evento_id);
  const participanteId = Number(req.body.participante_id);

  if (!Number.isInteger(eventoId) || !Number.isInteger(participanteId)) {
    return res.status(400).json({
      error: 'Campos obrigatórios inválidos: informe evento_id e participante_id numéricos.',
    });
  }

  const { data: evento, error: erroEvento } = await supabase
    .from('eventos')
    .select('id, titulo, data, vagas')
    .eq('id', eventoId)
    .maybeSingle();

  if (erroEvento) return res.status(500).json({ error: erroEvento.message });
  if (!evento) return res.status(404).json({ error: 'Evento não encontrado.' });

  if (new Date(evento.data) < new Date()) {
    return res.status(409).json({ error: 'Não é possível realizar inscrição em evento já encerrado.' });
  }

  const { data: participante, error: erroParticipante } = await supabase
    .from('participantes')
    .select('id, nome')
    .eq('id', participanteId)
    .maybeSingle();

  if (erroParticipante) return res.status(500).json({ error: erroParticipante.message });
  if (!participante) return res.status(404).json({ error: 'Participante não encontrado.' });

  const { data: jaInscrito, error: erroDuplicada } = await supabase
    .from('inscricoes')
    .select('id')
    .eq('evento_id', eventoId)
    .eq('participante_id', participanteId)
    .maybeSingle();

  if (erroDuplicada) return res.status(500).json({ error: erroDuplicada.message });

  if (jaInscrito) {
    return res.status(409).json({ error: 'Participante já está inscrito neste evento.' });
  }

  const { count, error: erroContagem } = await contarInscritos(eventoId);
  if (erroContagem) return res.status(500).json({ error: erroContagem.message });

  if (count >= evento.vagas) {
    return res.status(409).json({ error: 'Evento lotado: não há mais vagas disponíveis.' });
  }

  const { data, error } = await supabase
    .from('inscricoes')
    .insert([{ evento_id: eventoId, participante_id: participanteId }])
    .select()
    .single();

  if (error) {
    // 23505 = unique violado, caso duas inscrições iguais cheguem ao mesmo tempo
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Participante já está inscrito neste evento.' });
    }
    return res.status(500).json({ error: error.message });
  }

  return res.status(201).json(data);
});

// PATCH porque muda só um campo
router.patch('/:id/checkin', exigirOrganizador, async (req, res) => {
  const id = lerId(req);
  if (id === null) return res.status(400).json({ error: 'ID inválido.' });

  // Sem corpo marca presença; com { "presenca": false } desfaz o check-in
  let novaPresenca = true;
  if (req.body && typeof req.body.presenca === 'boolean') {
    novaPresenca = req.body.presenca;
  }

  const { data, error } = await supabase
    .from('inscricoes')
    .update({ presenca: novaPresenca })
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Inscrição não encontrada.' });

  return res.status(200).json(data);
});

router.delete('/:id', exigirOrganizador, async (req, res) => {
  const id = lerId(req);
  if (id === null) return res.status(400).json({ error: 'ID inválido.' });

  const { data, error } = await supabase
    .from('inscricoes')
    .delete()
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Inscrição não encontrada.' });

  return res.status(204).send();
});

module.exports = router;