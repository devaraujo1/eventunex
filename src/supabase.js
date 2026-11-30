require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Endereço do projeto e chave de acesso, lidos do .env (nunca escritos no código)
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

// Sem URL ou chave a API não funciona, então encerra o programa com uma mensagem clara
if (!supabaseUrl || !supabaseKey) {
  console.error('Erro: SUPABASE_URL ou SUPABASE_KEY não estão configurados no .env');
  process.exit(1);
}

// Cria a conexão com o Supabase. As rotas importam este mesmo objeto
const supabase = createClient(supabaseUrl, supabaseKey);

module.exports = supabase;
