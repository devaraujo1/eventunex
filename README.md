# EventUnex

API em Node.js + Express integrada ao Supabase (PostgreSQL) com interface web *mobile-first* para gestão de eventos académicos, inscrições e check-in de participantes.

## Como instalar e executar

1. Instale as dependências:
bash
npm install

2. Configure as variáveis de ambiente criando um arquivo `.env` a partir do `.env.example`:
bash
copy .env.example .env

(No Linux/macOS, use `cp .env.example .env` e preencha os valores no `.env`.)
3. Inicie o servidor:
bash
node server.js

4. Acesse a interface web em `http://localhost:3000`.

## Endpoints principais

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/health` | Verifica o estado da API e a conexão ao Supabase |
| `GET` | `/api/eventos` | Lista eventos com cálculo de `vagas_restantes` (suporta `?data=futuros`) |
| `GET` | `/api/eventos/:id` | Busca um evento específico pelo ID |
| `POST` | `/api/eventos` | Cria um novo evento |
| `PUT` | `/api/eventos/:id` | Atualiza um evento existente |
| `DELETE` | `/api/eventos/:id` | Remove um evento |
| `GET` | `/api/eventos/:id/inscritos` | Lista os inscritos de um evento e o resumo de vagas |
| `GET` | `/api/participantes` | Lista participantes cadastrados |
| `POST` | `/api/participantes` | Cadastra um novo participante |
| `POST` | `/api/inscricoes` | Registra a inscrição de um participante num evento |
| `PATCH` | `/api/inscricoes/:id/checkin` | Atualiza a presença (`presenca`) de uma inscrição |