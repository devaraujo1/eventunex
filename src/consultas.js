const supabase = require('./supabase');

// head: true só conta, não traz as linhas
async function contarInscritos(eventoId) {
  const { count, error } = await supabase
    .from('inscricoes')
    .select('*', { count: 'exact', head: true })
    .eq('evento_id', eventoId);

  return { count, error };
}

// Devolve { id do evento: inscritos }, tipo { 1: 4, 2: 3 }
async function contarInscritosPorEvento() {
  const { data, error } = await supabase
    .from('inscricoes')
    .select('evento_id');

  if (error) {
    return { error };
  }

  const contagem = {};
  for (const inscricao of data) {
    if (contagem[inscricao.evento_id] === undefined) {
      contagem[inscricao.evento_id] = 0;
    }
    contagem[inscricao.evento_id] = contagem[inscricao.evento_id] + 1;
  }
  return { contagem };
}

module.exports = { contarInscritos, contarInscritosPorEvento };
