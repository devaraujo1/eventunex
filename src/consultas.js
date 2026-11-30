// Consultas ao banco usadas em mais de uma rota
const supabase = require('./supabase');

// Quantas inscrições um evento tem. head: true = só conta, não traz as linhas
async function contarInscritos(eventoId) {
  const { count, error } = await supabase
    .from('inscricoes')
    .select('*', { count: 'exact', head: true })
    .eq('evento_id', eventoId);

  return { count, error };
}

// Conta as inscrições de todos os eventos de uma vez. Devolve um objeto no formato
// { idDoEvento: quantidade }, por exemplo { 1: 4, 2: 3 }
async function contarInscritosPorEvento() {
  const { data, error } = await supabase
    .from('inscricoes')
    .select('evento_id');

  if (error) {
    return { error };
  }

  const contagem = {};
  for (const inscricao of data) {
    // Se o evento ainda não tem contador, começa do 0; depois soma 1
    if (contagem[inscricao.evento_id] === undefined) {
      contagem[inscricao.evento_id] = 0;
    }
    contagem[inscricao.evento_id] = contagem[inscricao.evento_id] + 1;
  }
  return { contagem };
}

module.exports = { contarInscritos, contarInscritosPorEvento };
