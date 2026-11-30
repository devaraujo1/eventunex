# EventUnex

Projeto 4 da OAT2: **EventUnex – Eventos Acadêmicos e Inscrições**.

API REST em Node.js + Express para divulgar eventos acadêmicos (palestras, minicursos, workshops e semanas acadêmicas) e gerenciar as inscrições dos participantes. Os dados ficam em um banco PostgreSQL em produção no Supabase, então tudo o que é cadastrado continua salvo mesmo depois de reiniciar o servidor.

A interface web é *mobile-first* e consome a própria API com `fetch`. Ela tem duas áreas:

- **Aluno:** vitrine com os próximos eventos e as vagas restantes, e formulário de inscrição.
- **Organizador:** check-in (lista de presença), cadastro/edição/exclusão de eventos e gerenciamento das inscrições e dos participantes.

## Integrantes

- Vitor Hugo de Meneses Cerqueira
- Heitor Sales Souza
- Murilo Vinicius Lima de Araújo

Disciplina: Desenvolvimento de API's — Professor: Ramon da Paixão Muricy — Instituição: UNEX

## Tecnologias

- Node.js e Express.js (servidor e rotas)
- Supabase (PostgreSQL em produção) com a biblioteca `@supabase/supabase-js`
- dotenv (variáveis de ambiente)
- bcryptjs (hash da senha do organizador)
- HTML, CSS e JavaScript puro no front-end (`fetch` e DOM)

## Estrutura de pastas

```
OAT-2B/
├── server.js              # inicia o Express, monta as rotas, /health e serve a pasta public
├── src/
│   ├── supabase.js        # conexão com o Supabase usando o .env
│   ├── auth.js            # confere o token do organizador nas rotas protegidas
│   ├── validacoes.js      # lerId e validação/montagem de eventos e participantes
│   ├── consultas.js       # contagem de inscritos (usada em mais de uma rota)
│   ├── criar-organizador.js # cadastra organizador pelo terminal (senha em hash)
│   └── routes/
│       ├── eventos.js       # CRUD de eventos, filtro ?data=futuros e lista de inscritos
│       ├── participantes.js # CRUD de participantes
│       ├── inscricoes.js    # inscrição, cancelamento e check-in
│       └── login.js         # login do organizador (única rota do organizador sem token)
├── public/
│   ├── index.html             # página do aluno (programação e inscrição)
│   ├── organizador.html       # página do organizador (login e telas de gestão)
│   ├── style.css              # estilos mobile-first
│   ├── comum.js               # funções usadas nas duas páginas, incluindo o chamarApi
│   ├── aluno.js               # vitrine, formulário de inscrição e confirmação
│   ├── checkin.js             # lista de presença (Check-in e Desfazer)
│   ├── gerenciar-eventos.js   # cadastrar, editar e excluir eventos
│   ├── gerenciar-inscricoes.js # editar participante, cancelar inscrição, excluir participante
│   └── organizador.js         # login, sair e início da página do organizador
├── schema/
│   └── schema.sql         # criação das tabelas no Supabase
├── .env.example           # variáveis necessárias (sem valores)
├── .gitignore
├── package.json
└── README.md
```

Os arquivos JavaScript do front não usam `import`: o navegador roda cada `<script>` na ordem em que aparece no HTML, e todos dividem as mesmas funções. Por isso o `comum.js` vem primeiro (os outros usam as funções dele) e, no `organizador.html`, o `organizador.js` vem por último (é ele que começa a página).

## Banco de dados

O banco é um PostgreSQL hospedado no Supabase. São três tabelas relacionadas (uma inscrição liga um participante a um evento) e a tabela `organizadores`, usada só no login.

| Tabela | Campos |
| :--- | :--- |
| `eventos` | `id`, `titulo`, `descricao`, `data`, `local`, `vagas`, `created_at` |
| `participantes` | `id`, `nome`, `email` (único), `curso`, `created_at` |
| `inscricoes` | `id`, `evento_id`, `participante_id`, `data_inscricao`, `presenca` |
| `organizadores` | `id`, `nome`, `email` (único), `senha`, `created_at` |

O SQL que cria as tabelas está no arquivo [`schema/schema.sql`](schema/schema.sql). Para usar em um projeto novo do Supabase, abra o **SQL Editor**, cole o conteúdo do arquivo e clique em **Run**.

- `on delete cascade`: ao excluir um evento ou um participante, as inscrições ligadas a ele também são apagadas.
- `unique (evento_id, participante_id)`: o banco também impede a mesma pessoa duas vezes no mesmo evento.
- RLS (Row Level Security) fica ligado, com uma política aberta para a chave pública usada pela API. Isso é aceitável em um trabalho acadêmico; em um sistema real as políticas limitariam quem pode gravar.

## Variáveis de ambiente

As chaves do banco não ficam no código. Elas são lidas do arquivo `.env`, que está no `.gitignore`. O `.env.example` mostra quais variáveis são necessárias:

| Variável | Para que serve |
| :--- | :--- |
| `PORT` | Porta do servidor (padrão 3000) |
| `SUPABASE_URL` | Endereço do projeto no Supabase (Project Settings > API) |
| `SUPABASE_KEY` | Chave pública (anon/publishable) do projeto |
| `ORGANIZADOR_TOKEN` | Texto secreto que libera as rotas do organizador (invente um valor) |

## Login do organizador

O aluno usa `http://localhost:3000` sem login. O organizador entra em `http://localhost:3000/organizador.html`.

1. Cadastre um organizador. Não existe tela nem rota para isso: o cadastro fica só no back-end, de um destes jeitos:
   - pelo terminal, na pasta do projeto:
     ```bash
     node src/criar-organizador.js "Organizador" organizador@unex.edu.br sua-senha
     ```
   - ou direto no Supabase (SQL Editor):
     ```sql
     create extension if not exists pgcrypto with schema extensions;
     insert into organizadores (nome, email, senha)
     values ('Organizador', 'organizador@unex.edu.br', extensions.crypt('sua-senha', extensions.gen_salt('bf')));
     ```
2. O login (`POST /api/login`) busca o organizador pelo e-mail, confere a senha com `bcrypt.compare` e devolve o `ORGANIZADOR_TOKEN`.
3. O front guarda o token no `localStorage` e manda no header `x-organizador-token` em toda chamada do organizador.
4. As rotas marcadas com **(organizador)** na tabela de endpoints respondem `401` sem esse header.

A senha é guardada como hash bcrypt: nem quem abre o banco consegue ver a senha. Simplificação do trabalho: o token é o mesmo para todo organizador (num sistema real cada login geraria um token próprio, por exemplo JWT).

## Como instalar e executar

1. Clone o repositório e entre na pasta do projeto.

2. Instale as dependências:

```bash
npm install
```

3. Crie o arquivo `.env` a partir do `.env.example` e preencha `SUPABASE_URL`, `SUPABASE_KEY` e `ORGANIZADOR_TOKEN`:

```bash
copy .env.example .env
```

(No Linux/macOS, use `cp .env.example .env`.)

4. Se as tabelas ainda não existirem, abra o **SQL Editor** do Supabase, cole o conteúdo de `schema/schema.sql` e clique em **Run**.

5. Inicie o servidor:

```bash
node server.js
```

(Também dá para usar `npm start`, que roda o mesmo comando.)

6. Acesse a interface em `http://localhost:3000`. Para conferir a conexão com o banco, abra `http://localhost:3000/health`.

## Telas da interface

| Tela | O que faz | Rotas usadas |
| :--- | :--- | :--- |
| Programação (aluno) | Mostra os próximos eventos com "X de Y vagas restantes". Evento lotado aparece como "Esgotado" | `GET /api/eventos?data=futuros` |
| Inscrição (aluno) | Formulário com nome, e-mail e curso. Mostra em vermelho os erros da API (lotado, encerrado, já inscrito) | `POST /api/participantes`, `POST /api/inscricoes` |
| Check-in (organizador) | Lista de presença do evento, com botões Check-in e Desfazer | `GET /api/eventos/:id/inscritos`, `PATCH /api/inscricoes/:id/checkin` |
| Gerenciar eventos (organizador) | Formulário para cadastrar e editar, lista com Editar e Excluir | `GET`, `POST`, `PUT` e `DELETE` de `/api/eventos` |
| Gerenciar inscrições (organizador) | Inscritos do evento, com Editar participante, Cancelar inscrição e Excluir participante | `PUT` e `DELETE` de `/api/participantes/:id`, `DELETE /api/inscricoes/:id` |

O CSS é *mobile-first*: os estilos base são para celular (uma coluna, botões um embaixo do outro) e um `@media (min-width: 600px)` ajusta o layout para telas maiores.

## Regras de negócio e validações

| Situação | Status | Mensagem |
| :--- | :--- | :--- |
| Inscrição em evento lotado | `409` | Evento lotado: não há mais vagas disponíveis. |
| Inscrição em evento que já aconteceu | `409` | Não é possível realizar inscrição em evento já encerrado. |
| Mesmo participante duas vezes no mesmo evento | `409` | Participante já está inscrito neste evento. |
| Cadastro com e-mail que já existe | `409` | Já existe um participante com este e-mail. |
| Editar evento com menos vagas do que inscritos | `409` | O evento já tem X inscritos. O número de vagas não pode ser menor que isso. |
| Campo obrigatório faltando | `400` | Campos obrigatórios: ... |
| Título, local, nome ou curso só com espaços | `400` | ... não podem ficar em branco. |
| Vagas que não são número inteiro maior ou igual a 0 | `400` | O campo vagas deve ser um número inteiro maior ou igual a 0. |
| Data inválida | `400` | O campo data deve ser uma data válida. |
| E-mail sem @ | `400` | O campo email deve ser válido. |
| ID que não é número | `400` | ID inválido. |
| ID que não existe | `404` | Evento / Participante / Inscrição não encontrado(a). |

As vagas restantes são calculadas pela API (`vagas - número de inscritos`) e devolvidas no campo `vagas_restantes`.

## Códigos de status usados

| Código | Quando |
| :--- | :--- |
| `200` | Consulta ou atualização feita |
| `201` | Registro criado (POST) |
| `204` | Registro excluído (DELETE), sem corpo na resposta |
| `400` | Dados inválidos no corpo ou no ID |
| `404` | Registro não encontrado |
| `409` | Conflito com uma regra de negócio |
| `401` | Login inválido ou rota do organizador sem o token |
| `500` | Erro no servidor ou no banco |

## Endpoints

| Método | Rota | Descrição | Exemplo de corpo | Exemplo de resposta |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/login` | Login do organizador | `{ "email": "organizador@unex.edu.br", "senha": "sua-senha" }` | `200` `{ "token": "..." }` / `401` |
| `GET` | `/health` | Verifica a conexão com o Supabase | — | `200` `{ "ok": true, "message": "API EventUnex ligada ao Supabase com sucesso" }` |
| `GET` | `/api/eventos` | Lista todos os eventos com `vagas_restantes` | — | `200` `[{ "id": 1, "titulo": "Semana de Tecnologia da UNEX", "vagas": 100, "vagas_restantes": 94 }]` |
| `GET` | `/api/eventos?data=futuros` | Lista só os eventos de agora em diante | — | `200` mesmo formato da lista |
| `GET` | `/api/eventos/:id` | Busca um evento pelo ID | — | `200` `{ "id": 1, "titulo": "...", "vagas_restantes": 94 }` / `404` |
| `POST` | `/api/eventos` | Cria um evento (organizador) | `{ "titulo": "Workshop de Node.js", "descricao": "APIs REST", "data": "2027-03-10T22:00:00.000Z", "local": "Lab 3", "vagas": 25 }` | `201` evento criado / `400` |
| `PUT` | `/api/eventos/:id` | Atualiza um evento (todos os campos) (organizador) | mesmo corpo do POST | `200` evento atualizado / `400` / `404` / `409` |
| `DELETE` | `/api/eventos/:id` | Remove um evento e as inscrições dele (organizador) | — | `204` sem corpo / `404` |
| `GET` | `/api/eventos/:id/inscritos` | Lista os inscritos de um evento (organizador) | — | `200` `{ "evento": {...}, "total_inscritos": 6, "inscritos": [...] }` / `404` |
| `GET` | `/api/participantes` | Lista os participantes | — | `200` `[{ "id": 1, "nome": "Ana Souza", "email": "ana.souza@email.com", "curso": "Sistemas de Informação" }]` |
| `GET` | `/api/participantes/:id` | Busca um participante pelo ID | — | `200` participante / `404` |
| `POST` | `/api/participantes` | Cadastra um participante | `{ "nome": "Bruno Lima", "email": "bruno.lima@email.com", "curso": "Engenharia de Software" }` | `201` participante criado / `400` / `409` |
| `PUT` | `/api/participantes/:id` | Atualiza um participante (organizador) | mesmo corpo do POST | `200` participante atualizado / `400` / `404` / `409` |
| `DELETE` | `/api/participantes/:id` | Remove um participante e as inscrições dele (organizador) | — | `204` sem corpo / `404` |
| `POST` | `/api/inscricoes` | Inscreve um participante em um evento | `{ "evento_id": 4, "participante_id": 8 }` | `201` inscrição criada / `400` / `404` / `409` |
| `DELETE` | `/api/inscricoes/:id` | Cancela uma inscrição (organizador) | — | `204` sem corpo / `404` |
| `PATCH` | `/api/inscricoes/:id/checkin` | Marca ou desmarca a presença (organizador) | `{ "presenca": true }` (opcional) | `200` `{ "id": 29, "presenca": true }` / `404` |

## Exemplos completos

### Eventos

`GET /api/eventos` → `200`

```json
[
  {
    "id": 1,
    "titulo": "Semana de Tecnologia da UNEX",
    "descricao": "Palestras sobre IA, nuvem e mercado de TI.",
    "data": "2026-12-10T22:00:00+00:00",
    "local": "Auditório Principal",
    "vagas": 100,
    "created_at": "2026-11-30T03:53:12.237523+00:00",
    "vagas_restantes": 94
  }
]
```

`POST /api/eventos`

Corpo:

```json
{
  "titulo": "Workshop de Node.js",
  "descricao": "APIs REST na prática.",
  "data": "2027-03-10T22:00:00.000Z",
  "local": "Laboratório 3",
  "vagas": 25
}
```

Resposta `201`:

```json
{
  "id": 7,
  "titulo": "Workshop de Node.js",
  "descricao": "APIs REST na prática.",
  "data": "2027-03-10T22:00:00+00:00",
  "local": "Laboratório 3",
  "vagas": 25,
  "created_at": "2026-11-30T04:45:00.000000+00:00",
  "vagas_restantes": 25
}
```

Resposta `400` (faltando campo):

```json
{ "error": "Campos obrigatórios: titulo, data, local e vagas." }
```

Resposta `400` (título ou local só com espaços):

```json
{ "error": "Título e local não podem ficar em branco." }
```

`PUT /api/eventos/7`: mesmo corpo do POST. Resposta `200` com o evento atualizado.

Resposta `409` (vagas menores que o número de inscritos):

```json
{ "error": "O evento já tem 6 inscritos. O número de vagas não pode ser menor que isso." }
```

`GET /api/eventos/999` → `404`

```json
{ "error": "Evento não encontrado." }
```

`DELETE /api/eventos/7` → `204` (sem corpo)

`GET /api/eventos/1/inscritos` → `200`

```json
{
  "evento": {
    "id": 1,
    "titulo": "Semana de Tecnologia da UNEX",
    "data": "2026-12-10T22:00:00+00:00",
    "local": "Auditório Principal",
    "vagas": 100,
    "vagas_restantes": 94
  },
  "total_inscritos": 6,
  "inscritos": [
    {
      "id": 1,
      "data_inscricao": "2026-11-30T03:53:12.237523+00:00",
      "presenca": false,
      "participantes": {
        "id": 4,
        "nome": "Diego Santos",
        "email": "diego.santos@email.com",
        "curso": "Sistemas de Informação"
      }
    }
  ]
}
```

### Participantes

`POST /api/participantes`

Corpo:

```json
{ "nome": "Bruno Lima", "email": "bruno.lima@email.com", "curso": "Engenharia de Software" }
```

Resposta `201`:

```json
{
  "id": 2,
  "nome": "Bruno Lima",
  "email": "bruno.lima@email.com",
  "curso": "Engenharia de Software",
  "created_at": "2026-11-30T03:53:12.237523+00:00"
}
```

Resposta `400` (e-mail sem @):

```json
{ "error": "O campo email deve ser válido." }
```

Resposta `400` (nome ou curso só com espaços):

```json
{ "error": "Nome e curso não podem ficar em branco." }
```

Resposta `409` (e-mail já cadastrado):

```json
{ "error": "Já existe um participante com este e-mail." }
```

`PUT /api/participantes/2`: mesmo corpo do POST. Resposta `200` com o participante atualizado.

`GET /api/participantes/999` → `404`

```json
{ "error": "Participante não encontrado." }
```

`DELETE /api/participantes/2` → `204` (sem corpo)

### Inscrições

`POST /api/inscricoes`

Corpo:

```json
{ "evento_id": 4, "participante_id": 8 }
```

Resposta `201`:

```json
{
  "id": 29,
  "evento_id": 4,
  "participante_id": 8,
  "data_inscricao": "2026-11-30T04:24:10.000000+00:00",
  "presenca": false
}
```

Respostas `409` (regras de negócio):

```json
{ "error": "Evento lotado: não há mais vagas disponíveis." }
```

```json
{ "error": "Não é possível realizar inscrição em evento já encerrado." }
```

```json
{ "error": "Participante já está inscrito neste evento." }
```

Resposta `404` (evento ou participante inexistente):

```json
{ "error": "Evento não encontrado." }
```

`PATCH /api/inscricoes/29/checkin`

Corpo (opcional; sem corpo marca a presença):

```json
{ "presenca": true }
```

Resposta `200`:

```json
{
  "id": 29,
  "evento_id": 4,
  "participante_id": 8,
  "data_inscricao": "2026-11-30T04:24:10.000000+00:00",
  "presenca": true
}
```

`DELETE /api/inscricoes/29` → `204` (sem corpo)

`DELETE /api/inscricoes/999` → `404`

```json
{ "error": "Inscrição não encontrada." }
```
