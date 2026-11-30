// Carrega as variáveis do arquivo .env (PORT, SUPABASE_URL, SUPABASE_KEY, ORGANIZADOR_TOKEN) para process.env
require('dotenv').config();
const express = require('express');
const supabase = require('./src/supabase');

const app = express();
// Usa a porta do .env; se não tiver, usa a 3000
const PORT = process.env.PORT || 3000;

// Permite ler o corpo das requisições em JSON (req.body)
app.use(express.json());
// Serve os arquivos da pasta public (páginas do aluno e do organizador, CSS e JS) na raiz do site
app.use(express.static('public'));

// Cada grupo de rotas fica no seu arquivo dentro de src/routes
app.use('/api/eventos', require('./src/routes/eventos'));
app.use('/api/participantes', require('./src/routes/participantes'));
app.use('/api/inscricoes', require('./src/routes/inscricoes'));
app.use('/api/login', require('./src/routes/login'));

// Rota de teste: faz uma consulta simples no Supabase para ver se a conexão funciona
app.get('/health', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('eventos')
      .select('id')
      .limit(1);

    // O Supabase não lança exceção quando a consulta falha, ele devolve o erro em "error"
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
    // Aqui caem erros inesperados, como falta de internet
    return res.status(500).json({
      ok: false,
      message: 'Erro interno no servidor',
      error: erro.message,
    });
  }
});

// Liga o servidor e fica esperando requisições na porta escolhida
app.listen(PORT, () => {
  console.log(`Servidor EventUnex em execução em http://localhost:${PORT}`);
});
