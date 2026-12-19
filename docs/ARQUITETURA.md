# Arquitetura

Este documento explica como o backend da Alethea está organizado e porquê. Serve as duas cadeiras: a app de CMU consome esta API e a cadeira de SIC avalia o backend em si.

## Visão geral

```
 App móvel (Expo) · Vista TV · Postman
                 │  HTTPS / JSON
          ┌──────▼───────┐
          │ API Gateway  │  Nginx · routing, rate limit, X-Request-Id
          └──────┬───────┘
   ┌─────────┬───┴──────┬───────────┬──────────────┐
 Auth    Campanhas  Personagens   Dados      Notificações
 Node      Node     Node+GraphQL  Python         Node
   │         │          │           │              │
 Postgres  Postgres   MongoDB    Postgres       MongoDB
   └─────────┴──── RabbitMQ (exchange alethea.events) ──┘
```

O cliente só conhece o gateway. Cada serviço tem a sua base de dados e mais nenhum lhe acede diretamente (*database per service*). Quando um serviço precisa de dados de outro, pede-os pela API desse serviço ou recebe-os por evento.

## Serviços

| Serviço | Responsabilidade | Tecnologia | Base de dados | Rotas |
|---|---|---|---|---|
| **auth** | Registo, login, emissão de JWT, perfil e preferências | Node 22, Express 5 | PostgreSQL | `/api/auth/*`, `/api/users/*` |
| **campaigns** | Campanhas, membros, código de entrada, convites, sessões, presenças, notas | Node 22, Express 5 | PostgreSQL | `/api/campaigns/*`, `/api/sessions/*`, `/api/notes/*` |
| **characters** | Fichas de personagem flexíveis por sistema (atributos, recursos, perícias, rituais, armas) | Node 22, Express 5, Apollo Server | MongoDB | `/api/characters/*`, `/api/characters/graphql` |
| **dice** | Parser de expressões (`2d8+2`, `3d20kh1+5`), lançamentos, histórico, fórmulas guardadas | Python 3.13, FastAPI | PostgreSQL | `/api/dice/*` |
| **notifications** | Avisos para os utilizadores, gerados a partir de eventos | Node 22, Express 5 | MongoDB | `/api/notifications/*` |

### Porquê estas bases de dados

- **PostgreSQL** onde os dados são relacionais e precisam de integridade: utilizadores (email único), campanhas com membros, sessões e presenças, histórico de lançamentos.
- **MongoDB** onde a forma dos dados varia: uma ficha de Ordem Paranormal não tem os mesmos campos que uma de D&D, e uma notificação tem conteúdo diferente consoante o evento que a gerou.

### Porquê um serviço em Python

O serviço de dados é o mais isolado (só precisa de ler a ficha) e o que mais beneficia de testes de unidade ao parser. Escrevê-lo em FastAPI mostra que a arquitetura não depende da linguagem: o contrato é HTTP, JWT e eventos JSON.

## Organização interna de cada serviço

Todos seguem as mesmas camadas:

```
routes/       → mapeia URL e método para o controlador
controllers/  → valida o pedido (zod / pydantic) e escolhe o código HTTP
services/     → regras de negócio, sem saber nada de HTTP
models/       → acesso à base de dados
lib/          → logger, erros, autenticação, eventos, cliente HTTP
```

Os serviços recebem as dependências por parâmetro (`createAuthService({ users, sign, events })`), o que permite testar as regras de negócio sem base de dados nem RabbitMQ.

## Autenticação

1. O **auth** assina um JWT **RS256** com a chave privada (Docker secret `jwt_private`).
2. Os outros serviços validam o token **localmente** com a chave pública (secret `jwt_public`): não há uma chamada ao auth em cada pedido, por isso o auth não é um ponto único de falha para o resto da API.
3. O token leva `sub` (id do utilizador), `username` e `iss: alethea-auth`.

Autorização por papel: numa campanha, o `mestre` pode editar, convidar, agendar sessões e remover membros; o `jogador` vê a campanha e marca presença.

## Comunicação entre serviços

### Síncrona (HTTP)

Usada quando a resposta é precisa para responder ao utilizador:

| Quem chama | Quem responde | Para quê |
|---|---|---|
| campaigns | auth `GET /api/users/by-username/:u` | Encontrar o utilizador a convidar |
| characters | campaigns `GET /api/campaigns/:id/members/:userId` | Confirmar que o utilizador pertence à campanha da ficha |
| dice | characters `POST /api/characters/graphql` | Ler atributo e perícia para lançar a partir da ficha |
| dice | campaigns `GET /api/campaigns/:id/members/:userId` | Confirmar que quem lança ou vê lançamentos de uma campanha é membro |
| notifications | campaigns `GET /internal/campaigns/:id/members` | Saber a quem enviar o aviso |

Todas as chamadas têm **timeout de 2 s e um retry**. Se o outro serviço não responder, o pedido falha com `503` e uma mensagem clara, em vez de ficar pendurado. As rotas `/internal/*` não passam no gateway (devolve 404), só são acessíveis dentro da rede dos serviços.

### Assíncrona (RabbitMQ)

Exchange `alethea.events` do tipo *topic*. Cada mensagem tem o formato `{ type, at, payload }`.

| Evento | Publicado por | Consumido por | Efeito |
|---|---|---|---|
| `utilizador.registado` | auth | notifications | Aviso de boas-vindas |
| `utilizador.eliminado` | auth | campaigns, characters, notifications | Cada serviço apaga os dados desse utilizador |
| `convite.criado` | campaigns | notifications | Aviso ao convidado com o código da campanha |
| `sessao.agendada` | campaigns | notifications | Aviso a todos os membros |
| `campanha.eliminada` | campaigns | characters | As fichas da campanha ficam soltas (continuam dos donos) |
| `membro.removido` | campaigns | characters | As fichas desse jogador saem da campanha (removido pelo mestre ou saiu) |
| `dado.lancado` | dice | notifications | Aviso aos outros membros da campanha (só lançamentos feitos numa campanha) |

As filas são duráveis e cada serviço tem a sua (`campaigns.utilizadores`, `notifications.eventos`, …). Se um serviço estiver em baixo, as mensagens esperam na fila. As notificações têm um índice único `userId + eventId`, por isso receber o mesmo evento duas vezes não cria avisos duplicados.

## REST e GraphQL

A API é REST em todos os serviços. O serviço de personagens também tem **GraphQL**, porque a ficha é grande e cada ecrã precisa de uma parte diferente:

- a Home só precisa de `{ id name avatarUrl }`;
- a ficha precisa de recursos, perícias e rituais;
- o serviço de dados só precisa de `attribute(nome: "PRE")` e `skill(nome: "Percepção") { bonus }`.

## API Gateway

Nginx com:

- routing por prefixo para cada serviço, resolvido pelo DNS do Docker a cada pedido (uma réplica nova entra logo no balanceamento);
- **rate limiting** de 30 pedidos/s por IP;
- cabeçalho `X-Request-Id` gerado no gateway e propagado, para seguir um pedido nos logs de todos os serviços;
- `proxy_next_upstream`: se uma réplica falha, o pedido é repetido noutra;
- bloqueio de `/internal/*`.

## Logs e documentação

- Logs em **JSON** (pino nos serviços Node, formato igual em Python), com `service`, `requestId` e sem dados sensíveis (passwords e tokens são redigidos).
- Cada serviço publica **OpenAPI/Swagger** em `/api/<serviço>/docs`.
- A coleção Postman em [`postman/`](../postman) cobre todos os pedidos, incluindo GraphQL.

## Deploy e disponibilidade

### Desenvolvimento

`infra/docker-compose.yml` levanta tudo numa máquina: gateway, os 5 serviços, 3 PostgreSQL, 2 MongoDB e RabbitMQ.

### Docker Swarm

`infra/stack.yml`, com `infra/scripts/deploy-swarm.sh` para construir as imagens e fazer o deploy.

| Serviço | Réplicas |
|---|---|
| gateway | 2 |
| auth, campaigns, characters, notifications | 2 |
| dice | 3 (o serviço com mais pedidos durante uma sessão de jogo) |

Como não há ponto único de falha na camada aplicacional:

- **várias réplicas** de cada serviço, distribuídas pelo routing mesh do Swarm;
- **healthchecks** em todas as imagens: uma réplica que deixa de responder é substituída (`restart_policy: any`);
- **atualizações sem paragem**: `order: start-first`, uma réplica de cada vez, e **rollback automático** se a nova versão falhar;
- os serviços **não guardam estado em memória** (o estado está nas bases de dados e o token no cliente), por isso escalar é só `docker service scale alethea_dice=5`;
- os eventos ficam no RabbitMQ enquanto um consumidor está em baixo.

Nas bases de dados, a versão de demonstração usa uma instância por serviço. Em produção, o MongoDB passaria a *replica set* de 3 nós e o PostgreSQL teria uma réplica de leitura com failover; o código não muda, só as connection strings.

## Testes

| Serviço | Ferramenta | O que cobre |
|---|---|---|
| auth | vitest | Registo, login, emails duplicados, eliminação com evento |
| campaigns | vitest | Código de entrada, papéis de mestre/jogador, convites, eventos |
| characters | vitest | Consultas GraphQL da Home e do serviço Dados |
| dice | pytest | Parser (vantagem, desvantagem, limites, expressões inválidas) e lançamentos a partir da ficha |
| notifications | vitest | Destinatários de cada evento e limpeza ao eliminar a conta |

O CI (`.github/workflows/ci.yml`) corre typecheck, lint, todos os testes, constrói as 6 imagens e valida o compose e o stack em cada push e pull request.
