const express = require('express');
const supabase = require('../supabase');

const router = express.Router();

// Confere os campos do evento. Devolve a mensagem de erro ou null se estiver tudo certo
// (usada no POST e no PUT)
function validarEvento(body) {
  const { titulo, data, local, vagas } = body;
  if (!titulo || !data || !local || vagas === undefined || vagas === null) {
    return 'Campos obrigatórios: titulo, data, local e vagas.';
  }
  // trim() tira os espaços: um título só com espaços conta como vazio
  if (String(titulo).trim() === '' || String(local).trim() === '') {
    return 'Título e local não podem ficar em branco.';
  }
  const vagasNum = Number(vagas);
  if (!Number.isInteger(vagasNum) || vagasNum < 0) {
    return 'O campo vagas deve ser um número inteiro maior ou igual a 0.';
  }
  const dataValida = new Date(data);
  if (Number.isNaN(dataValida.getTime())) {
    return 'O campo data deve ser uma data válida.';
  }
  return null;
}

// Monta o objeto que vai para o banco (usado no POST e no PUT).
// A descrição é opcional: se não vier, grava null
function montarEvento(body) {
  let descricao = null;
  if (body.descricao) {
    descricao = body.descricao;
  }

  return {
    titulo: String(body.titulo).trim(),
    descricao: descricao,
    data: body.data,
    local: String(body.local).trim(),
    vagas: Number(body.vagas),
  };
}

// Conta quantas inscrições cada evento tem. Devolve um objeto no formato
// { idDoEvento: quantidade }, por exemplo { 1: 4, 2: 3 }
async function contarInscritosPorEvento() {
  const { data, error } = await supabase
    .from('inscricoes')
    .select('evento_id');

  if (error) return { error };

  const contagem = {};
  for (const row of data || []) {
    contagem[row.evento_id] = (contagem[row.evento_id] || 0) + 1;
  }
  return { contagem };
}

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
  const resultado = (eventos || []).map((ev) => {
    const inscritosCount = contagem[ev.id] || 0;
    return {
      ...ev,
      vagas_restantes: Math.max(0, ev.vagas - inscritosCount),
    };
  });

  return res.status(200).json(resultado);
});

// Listar inscritos de um evento específico
router.get('/:id/inscritos', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'ID inválido.' });
  }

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

  const totalInscritos = (inscritos || []).length;
  return res.status(200).json({
    evento: {
      ...evento,
      vagas_restantes: Math.max(0, evento.vagas - totalInscritos),
    },
    total_inscritos: totalInscritos,
    inscritos: inscritos || [],
  });
});

// Buscar evento por ID 
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'ID inválido.' });
  }

  const { data: evento, error } = await supabase
    .from('eventos')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!evento) return res.status(404).json({ error: 'Evento não encontrado.' });

  const { count, error: erroContagem } = await supabase
    .from('inscricoes')
    .select('*', { count: 'exact', head: true })
    .eq('evento_id', id);

  if (erroContagem) return res.status(500).json({ error: erroContagem.message });

  return res.status(200).json({
    ...evento,
    vagas_restantes: Math.max(0, evento.vagas - (count || 0)),
  });
});

// Criar evento
router.post('/', async (req, res) => {
  const erroValidacao = validarEvento(req.body);
  if (erroValidacao) {
    return res.status(400).json({ error: erroValidacao });
  }

  const payload = montarEvento(req.body);

  const { data, error } = await supabase
    .from('eventos')
    .insert([payload])
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  return res.status(201).json({ ...data, vagas_restantes: data.vagas });
});

// Atualizar evento
router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'ID inválido.' });
  }

  const erroValidacao = validarEvento(req.body);
  if (erroValidacao) {
    return res.status(400).json({ error: erroValidacao });
  }

  const payload = montarEvento(req.body);

  // Conta os inscritos antes de salvar: as vagas não podem ficar abaixo disso
  const { count, error: erroContagem } = await supabase
    .from('inscricoes')
    .select('*', { count: 'exact', head: true })
    .eq('evento_id', id);

  if (erroContagem) return res.status(500).json({ error: erroContagem.message });

  if (payload.vagas < count) {
    return res.status(409).json({
      error: 'O evento já tem ' + count + ' inscritos. O número de vagas não pode ser menor que isso.',
    });
  }

  const { data, error } = await supabase
    .from('eventos')
    .update(payload)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Evento não encontrado.' });

  return res.status(200).json({
    ...data,
    vagas_restantes: Math.max(0, data.vagas - (count || 0)),
  });
});

// Remover evento
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'ID inválido.' });
  }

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