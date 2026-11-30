// Lê as variáveis do .env
require('dotenv').config();
const express = require('express');
const supabase = require('./src/supabase');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static('public'));

app.use('/api/eventos', require('./src/routes/eventos'));
app.use('/api/participantes', require('./src/routes/participantes'));
app.use('/api/inscricoes', require('./src/routes/inscricoes'));
app.use('/api/login', require('./src/routes/login'));

// Testa a conexão com o Supabase
app.get('/health', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('eventos')
      .select('id')
      .limit(1);

    // O Supabase não lança exceção, ele devolve o erro em error
    if (error) {
      return res.status(500).json({
        ok: false,
        message: 'Falha ao consultar a tabela eventos no Supabase',
        error: error.message,
      });
    }

    return res.status(200).json({
      ok: true,
      message: 'API EventUnex ligada ao Supabase com sucesso',
      sampleCount: data.length,
    });
  } catch (erro) {
    return res.status(500).json({
      ok: false,
      message: 'Erro interno no servidor',
      error: erro.message,
    });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor EventUnex em execução em http://localhost:${PORT}`);
});
