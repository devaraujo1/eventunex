# EventUnex

Projeto 4 da OAT2: EventUnex – Eventos Acadêmicos e Inscrições.

API em Node.js + Express para divulgar eventos acadêmicos (palestras, minicursos, workshops) e controlar as inscrições. Os dados ficam no Supabase (PostgreSQL).

Tem uma parte web que usa a própria API:

- **Aluno** (`/`): vê os próximos eventos com as vagas restantes e se inscreve.
- **Organizador** (`/organizador.html`): faz login, cadastra/edita/exclui eventos, faz o check-in e gerencia as inscrições.

## Integrantes

- Vitor Hugo de Meneses Cerqueira
- Heitor Sales Souza
- Murilo Vinicius Lima de Araújo

Desenvolvimento de API's – Prof. Ramon da Paixão Muricy – UNEX

## Tecnologias

Node.js, Express, Supabase (`@supabase/supabase-js`), dotenv, bcryptjs e HTML/CSS/JavaScript puro no front.

## Estrutura

```
server.js            inicia o servidor e monta as rotas
src/
  supabase.js        conexão com o banco
  auth.js            confere o token do organizador
  validacoes.js      validação de eventos e participantes
  consultas.js       contagem de inscritos
  criar-organizador.js
  routes/            eventos, participantes, inscricoes e login
public/              páginas do aluno e do organizador
schema/schema.sql    criação das tabelas
```

No front não tem `import`: os scripts carregam na ordem do HTML, por isso o `comum.js` vem primeiro.

## Como rodar

1. Instalar as dependências:

```bash
npm install
```

2. Copiar o `.env.example` para `.env` e preencher:

```bash
copy .env.example .env
```

| Variável | O que é |
| :--- | :--- |
| `PORT` | Porta do servidor (padrão 3000) |
| `SUPABASE_URL` | URL do projeto no Supabase |
| `SUPABASE_KEY` | Chave anon/publishable |
| `ORGANIZADOR_TOKEN` | Token que libera as rotas do organizador (qualquer texto) |

3. Se o banco estiver vazio, rodar o `schema/schema.sql` no SQL Editor do Supabase.

4. Iniciar:

```bash
npm start
```

Abrir `http://localhost:3000`. Para testar a conexão com o banco: `http://localhost:3000/health`.

## Login do organizador

Não tem tela de cadastro de organizador. Para criar um:

```bash
node src/criar-organizador.js "Organizador" organizador@unex.edu.br sua-senha
```

A senha fica salva como hash bcrypt. No login (`POST /api/login`) a API confere a senha e devolve o `ORGANIZADOR_TOKEN`. O front guarda esse token no `localStorage` e manda no header `x-organizador-token`. Sem ele, as rotas do organizador respondem `401`.

O token é o mesmo para todos os organizadores. Foi uma simplificação nossa: num sistema real cada login geraria um token próprio (JWT, por exemplo).

## Banco de dados

| Tabela | Campos |
| :--- | :--- |
| `eventos` | `id`, `titulo`, `descricao`, `data`, `local`, `vagas`, `created_at` |
| `participantes` | `id`, `nome`, `email` (único), `curso`, `created_at` |
| `inscricoes` | `id`, `evento_id`, `participante_id`, `data_inscricao`, `presenca` |
| `organizadores` | `id`, `nome`, `email` (único), `senha`, `created_at` |

- Excluir um evento ou participante apaga as inscrições dele (`on delete cascade`).
- O banco não deixa a mesma pessoa se inscrever duas vezes no mesmo evento (`unique (evento_id, participante_id)`).

## Endpoints

**(org)** = precisa do token do organizador.

| Método | Rota | O que faz |
| :--- | :--- | :--- |
| `POST` | `/api/login` | Login do organizador |
| `GET` | `/health` | Testa a conexão com o Supabase |
| `GET` | `/api/eventos` | Lista os eventos com `vagas_restantes` |
| `GET` | `/api/eventos?data=futuros` | Só os eventos que ainda vão acontecer |
| `GET` | `/api/eventos/:id` | Busca um evento |
| `POST` | `/api/eventos` | Cadastra evento (org) |
| `PUT` | `/api/eventos/:id` | Edita evento (org) |
| `DELETE` | `/api/eventos/:id` | Exclui evento (org) |
| `GET` | `/api/eventos/:id/inscritos` | Inscritos de um evento (org) |
| `GET` | `/api/participantes` | Lista os participantes |
| `GET` | `/api/participantes/:id` | Busca um participante |
| `POST` | `/api/participantes` | Cadastra participante |
| `PUT` | `/api/participantes/:id` | Edita participante (org) |
| `DELETE` | `/api/participantes/:id` | Exclui participante (org) |
| `POST` | `/api/inscricoes` | Inscreve um participante num evento |
| `PATCH` | `/api/inscricoes/:id/checkin` | Marca ou desmarca presença (org) |
| `DELETE` | `/api/inscricoes/:id` | Cancela inscrição (org) |

Exemplos de corpo:

```
POST /api/eventos
{ "titulo": "Workshop de Node.js", "descricao": "APIs REST", "data": "2027-03-10T22:00:00.000Z", "local": "Lab 3", "vagas": 25 }

POST /api/participantes
{ "nome": "Bruno Lima", "email": "bruno.lima@email.com", "curso": "Engenharia de Software" }

POST /api/inscricoes
{ "evento_id": 4, "participante_id": 8 }

PATCH /api/inscricoes/:id/checkin   (sem corpo marca presença)
{ "presenca": false }
```

## Regras e erros

| Situação | Status |
| :--- | :--- |
| Evento lotado | `409` |
| Inscrição em evento que já passou | `409` |
| Mesma pessoa duas vezes no mesmo evento | `409` |
| E-mail já cadastrado | `409` |
| Editar evento com menos vagas do que inscritos | `409` |
| Campo obrigatório faltando ou só com espaços | `400` |
| Vagas que não são inteiro ≥ 0, data inválida, e-mail sem @ | `400` |
| ID que não é número | `400` |
| ID que não existe | `404` |
| Rota do organizador sem token ou login errado | `401` |

Os erros voltam como `{ "error": "mensagem" }`. Cadastro devolve `201` e exclusão devolve `204` sem corpo.
