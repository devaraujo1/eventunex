# EventUnex

Projeto 4 da OAT2 - Eventos Acadêmicos e Inscrições

Disciplina: Desenvolvimento de API's

Professor: Ramon da Paixão Muricy

Integrantes:
- Vitor Hugo de Meneses Cerqueira
- Heitor Sales Souza
- Murilo Vinicius Lima de Araújo

## Sobre

API feita em Node.js com Express para cadastrar eventos da faculdade (palestras, minicursos, workshops) e as inscrições dos alunos. O banco é PostgreSQL no Supabase.

Também fizemos as telas em HTML, CSS e JS puro:
- `index.html`: o aluno vê os próximos eventos e se inscreve
- `organizador.html`: o organizador faz login e cadastra eventos, faz o check-in e gerencia as inscrições

## Como rodar

```bash
npm install
```

Criar o arquivo `.env` (dá pra copiar o `.env.example`) com:

```
PORT=3000
SUPABASE_URL=url do projeto no supabase
SUPABASE_KEY=chave anon do supabase
ORGANIZADOR_TOKEN=qualquer texto
```

Se o banco ainda não tiver as tabelas, rodar o `schema/schema.sql` no SQL Editor do Supabase.

```bash
npm start
```

Depois é só abrir http://localhost:3000. A rota http://localhost:3000/health serve pra ver se o banco conectou.

## Organizador

Não tem tela pra cadastrar organizador, então criamos pelo terminal:

```bash
node src/criar-organizador.js "Organizador" organizador@unex.edu.br senha123
```

A senha é salva com bcrypt. Quando o organizador faz login a API devolve o token do `.env`, e o front manda ele no header `x-organizador-token`. As rotas do organizador sem esse header dão 401.

O token é o mesmo pra todo organizador. Sabemos que num sistema real o certo seria um token por login (JWT), mas deixamos assim pra simplificar.

## Banco

Tabelas: `eventos`, `participantes`, `inscricoes` e `organizadores`. Os campos estão no `schema/schema.sql`.

A inscrição liga um participante a um evento. Se apagar o evento ou o participante, as inscrições dele são apagadas junto (cascade). O e-mail do participante é único e a mesma pessoa não pode se inscrever duas vezes no mesmo evento.

## Rotas

As que têm * precisam do token do organizador.

| Método | Rota | Descrição |
| --- | --- | --- |
| POST | /api/login | login do organizador |
| GET | /health | testa a conexão com o banco |
| GET | /api/eventos | lista os eventos com as vagas restantes |
| GET | /api/eventos?data=futuros | só os eventos que ainda vão acontecer |
| GET | /api/eventos/:id | busca um evento |
| POST | /api/eventos * | cadastra evento |
| PUT | /api/eventos/:id * | edita evento |
| DELETE | /api/eventos/:id * | apaga evento |
| GET | /api/eventos/:id/inscritos * | inscritos de um evento |
| GET | /api/participantes | lista participantes |
| GET | /api/participantes/:id | busca um participante |
| POST | /api/participantes | cadastra participante |
| PUT | /api/participantes/:id * | edita participante |
| DELETE | /api/participantes/:id * | apaga participante |
| POST | /api/inscricoes | faz a inscrição |
| PATCH | /api/inscricoes/:id/checkin * | marca ou desmarca presença |
| DELETE | /api/inscricoes/:id * | cancela inscrição |

Exemplo de evento:

```json
{ "titulo": "Workshop de Node.js", "descricao": "APIs REST", "data": "2027-03-10T22:00:00.000Z", "local": "Lab 3", "vagas": 25 }
```

Exemplo de participante:

```json
{ "nome": "Bruno Lima", "email": "bruno.lima@email.com", "curso": "Engenharia de Software" }
```

Exemplo de inscrição:

```json
{ "evento_id": 4, "participante_id": 8 }
```

No check-in, mandar sem corpo marca presença e `{ "presenca": false }` desmarca.

## Validações

- evento lotado, evento que já passou, inscrição repetida ou e-mail já cadastrado: 409
- não dá pra editar um evento deixando menos vagas do que inscritos: 409
- campo obrigatório vazio, vagas negativas ou quebradas, data inválida, e-mail sem @ ou id que não é número: 400
- id que não existe: 404
- erro no banco: 500

As mensagens de erro vêm em `{ "error": "..." }`.
