# Roteiro da apresentação: EventUnex

Cerca de 13 minutos, 12 slides. O mesmo texto está nas anotações do apresentador de cada slide do PPTX.

| Quem | Slides | Tempo |
| :--- | :--- | :--- |
| Vitor | 1 a 5, 11 e 12 | 4 min 30 |
| Heitor | 6 e 7 | 4 min 30 |
| Murilo | 8 a 10 | 4 min |

Antes de começar, deixe aberto: o servidor rodando (`node server.js`), a interface em `http://localhost:3000`, o Table Editor do Supabase e o Postman com a coleção EventUnex.

## Slide 1. Capa (Vitor, 20 s)

Bom dia, professor e turma. Vamos apresentar o EventUnex, o Projeto 4 da OAT2. É um sistema para divulgar eventos acadêmicos, como palestras, minicursos e workshops, e controlar as inscrições dos alunos.

## Slide 2. Quem apresenta (Vitor, 20 s)

Eu sou o Vitor, e comigo estão o Heitor e o Murilo. Este é o nosso trabalho da disciplina de Desenvolvimento de API’s, com o professor Ramon. Eu começo pela ideia do sistema e pela estrutura, o Heitor mostra a interface funcionando e o Murilo mostra a API no Postman.

## Slide 3. Duas áreas, um sistema (Vitor, 50 s)

O sistema tem duas áreas. Na área do aluno, ele vê a vitrine com os próximos eventos e quantas vagas ainda restam, e faz a inscrição com nome, e-mail e curso. Quando o evento enche, ele aparece como esgotado. Na área do organizador, dá para fazer o check-in dos inscritos, com botão de desfazer caso marque errado, cadastrar, editar e excluir eventos, e gerenciar as inscrições e os participantes.

## Slide 4. Como as partes conversam (Vitor, 1 min)

A arquitetura tem três partes. O front-end é HTML, CSS e JavaScript puro, na pasta public. Ele chama a API com fetch e recebe JSON. A API é feita em Node.js com Express: o server.js liga o servidor e monta as rotas, que ficam em três arquivos, eventos, participantes e inscrições. Os dados ficam no Supabase, que é um PostgreSQL na nuvem, e a API se conecta com a biblioteca supabase-js. A URL e a chave do banco ficam no .env, que não vai para o GitHub. No repositório vai só o .env.example, com os nomes das variáveis.

## Slide 5. Três tabelas no Supabase (Vitor, 1 min)

O banco tem três tabelas. Eventos guarda título, descrição, data, local e vagas. Participantes guarda nome, e-mail e curso, e o e-mail é único. Inscrições liga um participante a um evento e guarda se ele teve presença. Algumas regras ficam no próprio banco: o unique impede a mesma pessoa duas vezes no mesmo evento, o on delete cascade apaga as inscrições quando o evento ou o participante é excluído, e vagas não pode ser negativo. O SQL de criação está no schema.sql. Agora o Heitor vai mostrar a interface funcionando.

## Slide 6. Interface que consome a API (Heitor, 1 min)

A interface usa três coisas que foram pedidas. O fetch, que faz as chamadas para a API, por exemplo o GET em /api/eventos?data=futuros, que monta a vitrine. O DOM, porque os cards e as listas são criados pelo JavaScript com createElement e textContent, a partir do JSON que a API devolve. E o mobile-first: o CSS base é para celular, com uma coluna e botões um embaixo do outro, e um @media de 600 pixels ajusta para telas maiores. Os erros da API aparecem na tela em vermelho, com a mensagem do servidor.

## Slide 7. Ao vivo: o fluxo completo (Heitor, 3 min 30)

(Fazer ao vivo, falando enquanto mostra.) 1. Na área Organizador, em Gerenciar eventos, cadastro um evento novo: a interface fez um POST para /api/eventos e a API respondeu 201. 2. No Supabase, Table Editor, tabela eventos, atualizo: o evento está gravado no banco. 3. Na área do aluno, inscrevo alguém nesse evento: as vagas restantes diminuem, porque a API calcula vagas menos inscritos. Se der tempo, tento o mesmo e-mail de novo e mostro a mensagem de já inscrito. 4. No Check-in, marco a presença e clico em Desfazer: isso usa o PATCH em /api/inscricoes/:id/checkin. 5. Edito o local ou as vagas e mostro a mudança no Supabase. 6. Excluo o evento e atualizo o Supabase: a API respondeu 204, sem corpo, e o evento sumiu, junto com as inscrições, por causa do cascade. Agora o Murilo vai mostrar as rotas no Postman.

## Slide 8. 16 rotas REST (Murilo, 1 min)

A API tem 16 rotas, organizadas por recurso. Em eventos temos listar, listar só os futuros, buscar por id, ver os inscritos, criar, editar e excluir. Em participantes, o CRUD completo. Em inscrições, inscrever, cancelar e fazer check-in. E a rota /health testa a conexão com o Supabase. Cada verbo tem seu papel: GET consulta, POST cria e devolve 201, PUT atualiza e devolve 200, PATCH muda só a presença, e DELETE devolve 204, sem corpo.

## Slide 9. Regras de negócio viram status HTTP (Murilo, 1 min)

As regras de negócio ficam na API. Quando algo entra em conflito com a regra, a resposta é 409: evento lotado, evento que já aconteceu, aluno já inscrito no mesmo evento, e-mail já cadastrado, e editar um evento com menos vagas do que inscritos. Dado inválido no corpo é 400: campo obrigatório faltando, texto só com espaços, vagas que não são número inteiro, data ou e-mail inválidos. ID que não existe é 404. E todas as respostas de erro vêm em JSON, com o campo error.

## Slide 10. Ao vivo: testes no Postman (Murilo, 2 min)

(Fazer ao vivo.) 1. Rodo o Health: status 200, a API está ligada ao Supabase. 2. Em Eventos, rodo Criar evento: 201, e o evento volta com id e vagas_restantes. 3. Em Erros tratados, rodo 400 - Título só com espaços: a API não aceita texto em branco. 4. Rodo 409 - Inscrição duplicada: a mesma pessoa não entra duas vezes no mesmo evento. 5. Rodo 404 - Evento inexistente. 6. Em Limpeza, rodo Excluir evento: 204, sem corpo. A coleção tem 28 requisições, em seis pastas, e está no repositório, na pasta postman. Volto para o Vitor fechar.

## Slide 11. Tudo documentado no README (Vitor, 50 s)

Tudo está documentado no README: como instalar e rodar, as variáveis de ambiente, as tabelas, todas as rotas com exemplos de corpo e de resposta, e a tabela de regras e status. Junto vão o schema.sql, o .env.example e a coleção do Postman. Resumindo: o EventUnex é uma API REST com Express, salva os dados de verdade no Supabase, tem uma interface mobile-first que consome a API com fetch, e aplica as regras de negócio com os códigos de status corretos.

## Slide 12. Obrigado (Vitor, 10 s)

Obrigado. Estamos à disposição para perguntas.

## Se o professor perguntar

- **Por que 409 e não 400?** 400 é quando o dado veio errado. 409 é quando o dado está certo, mas conflita com o estado atual, como evento lotado.
- **Onde fica a chave do banco?** No .env, que está no .gitignore. O código lê com dotenv.
- **Como as vagas restantes são calculadas?** A API conta as inscrições do evento e faz vagas menos inscritos.
- **O que acontece se a internet cair?** O Supabase devolve erro e a API responde 500 com a mensagem.
- **Por que validar na API se o banco já tem unique?** A API dá uma mensagem clara antes; o banco é a última garantia.
