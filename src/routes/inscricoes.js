const express = require('express');
const supabase = require('../supabase');

const router = express.Router();

// Realizar uma inscrição aplicando regras de evento encerrado, duplicidade e lotação
router.post('/', async (req, res) => {
  const eventoId = Number(req.body.evento_id);
  const participanteId = Number(req.body.participante_id);

  if (!Number.isInteger(eventoId) || !Number.isInteger(participanteId)) {
    return res.status(400).json({
      error: 'Campos obrigatórios inválidos: informe evento_id e participante_id numéricos.',
    });
  }

  // 1. Verificar se o evento existe, se já encerrou e quantas vagas possui
  const { data: evento, error: erroEvento } = await supabase
    .from('eventos')
    .select('id, titulo, data, vagas')
    .eq('id', eventoId)
    .maybeSingle(); // devolve o evento ou null se o id não existir

  if (erroEvento) {
    return res.status(500).json({ error: erroEvento.message });
  }
  if (!evento) {
    return res.status(404).json({ error: 'Evento não encontrado.' });
  }
  if (new Date(evento.data) < new Date()) {
    return res.status(409).json({ error: 'Não é possível realizar inscrição em evento já encerrado.' });
  }

  // 2. Verificar se o participante existe
  const { data: participante, error: erroPart } = await supabase
    .from('participantes')
    .select('id, nome')
    .eq('id', participanteId)
    .maybeSingle();

  if (erroPart) {
    return res.status(500).json({ error: erroPart.message });
  }
  if (!participante) {
    return res.status(404).json({ error: 'Participante não encontrado.' });
  }

  // 3. Verificar se já existe inscrição do participante neste evento
  const { data: jaInscrito, error: erroDup } = await supabase
    .from('inscricoes')
    .select('id')
    .eq('evento_id', eventoId)
    .eq('participante_id', participanteId)
    .maybeSingle();

  if (erroDup) {
    return res.status(500).json({ error: erroDup.message });
  }
  if (jaInscrito) {
    return res.status(409).json({ error: 'Participante já está inscrito neste evento.' });
  }

  // 4. Conferir se o evento já atingiu o limite de vagas
  const { count, error: erroContagem } = await supabase
    .from('inscricoes')
    .select('*', { count: 'exact', head: true })
    .eq('evento_id', eventoId);

  if (erroContagem) {
    return res.status(500).json({ error: erroContagem.message });
  }
  if (count >= evento.vagas) {
    return res.status(409).json({ error: 'Evento lotado: não há mais vagas disponíveis.' });
  }

  // 5. Inserir a inscrição no banco
  const { data, error } = await supabase
    .from('inscricoes')
    .insert([{ evento_id: eventoId, participante_id: participanteId }])
    .select()
    .single();

  if (error) {
    // 23505 é o código do PostgreSQL para "valor repetido" (unique evento_id + participante_id).
    // Garante o 409 mesmo se duas inscrições iguais chegarem ao mesmo tempo
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Participante já está inscrito neste evento.' });
    }
    return res.status(500).json({ error: error.message });
  }

  return res.status(201).json(data);
});

// Realizar check-in (marca presenca = true)
router.patch('/:id/checkin', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'ID inválido.' });
  }

  // Sem corpo marca presença. Com { "presenca": false } desfaz o check-in.
  // req.body pode vir vazio (undefined) quando o PATCH não manda corpo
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

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  if (!data) {
    return res.status(404).json({ error: 'Inscrição não encontrada.' });
  }

  return res.status(200).json(data);
});

// Remover uma inscrição pelo id
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'ID inválido.' });
  }

  const { data, error } = await supabase
    .from('inscricoes')
    .delete()
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  if (!data) {
    return res.status(404).json({ error: 'Inscrição não encontrada.' });
  }

  // 204 = deu certo e não há nada para devolver no corpo
  return res.status(204).send();
});

module.exports = router;