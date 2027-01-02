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

No Docker Swarm cada caixa acima tem várias réplicas, e as bases de dados e o RabbitMQ são clusters de 3 nós (ver [Alta disponibilidade](#alta-disponibilidade-análise-de-pontos-únicos-de-falha)):

```
            Clientes ──► porta 8080 em qualquer nó (routing mesh)
                                 │
                    gateway ×2 (Nginx, X-Request-Id)
                                 │
   auth ×2 · campaigns ×2 · characters ×2 · dice ×3 · notifications ×2 · realtime ×2
        │                  │                           │
   proxy ×2 (HAProxy)      │                           │
    │           │          │                           │
 PostgreSQL   RabbitMQ   MongoDB rs0              Loki ◄── Alloy (todos os logs)
 Patroni ×3   ×3 quorum  ×3                         │
 etcd ×3                                         Grafana
```

O cliente só conhece o gateway. Cada serviço tem a sua base de dados e mais nenhum lhe acede diretamente (*database per service*). Quando um serviço precisa de dados de outro, pede-os pela API desse serviço ou recebe-os por evento.

## Serviços

| Serviço | Responsabilidade | Tecnologia | Base de dados | Rotas |
|---|---|---|---|---|
| **auth** | Registo, login, emissão de JWT, perfil e preferências | Node 22, Express 5 | PostgreSQL | `/api/auth/*`, `/api/users/*` |
| **campaigns** | Campanhas, membros, código de entrada, convites, sessões, presenças, diário, notas | Node 22, Express 5 | PostgreSQL | `/api/campaigns/*`, `/api/sessions/*`, `/api/notes/*` |
| **characters** | Fichas de personagem flexíveis por sistema (atributos, recursos, perícias, rituais, armas) | Node 22, Express 5, Apollo Server | MongoDB | `/api/characters/*`, `/api/characters/graphql` |
| **dice** | Parser de expressões (`2d8+2`, `3d20kh1+5`), lançamentos, histórico, fórmulas guardadas | Python 3.13, FastAPI | PostgreSQL | `/api/dice/*` |
| **notifications** | Avisos para os utilizadores, gerados a partir de eventos | Node 22, Express 5 | MongoDB | `/api/notifications/*` |
| **realtime** | Mesa de combate: iniciativa, turnos, PV e condições, com difusão por WebSocket | Node 22, Express 5, `ws` | PostgreSQL | `/api/combates/*` |

### Porquê estas bases de dados

- **PostgreSQL** onde os dados são relacionais e precisam de integridade: utilizadores (email único), campanhas com membros, sessões e presenças, histórico de lançamentos, combates (escritas concorrentes sobre a mesma linha).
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

**Recuperar a palavra-passe:** `POST /api/auth/password/forgot` envia por email um código de 8 caracteres, e `POST /api/auth/password/reset` troca-o por uma palavra-passe nova. O código vale 15 minutos, serve uma vez e aceita 5 tentativas; a base de dados guarda só o hash. A resposta é igual quer a conta exista ou não. O servidor de email define-se em `SMTP_URL`: em desenvolvimento é o Mailpit (`http://localhost:8025`); no Swarm é externo, define-se em `infra/secrets/swarm.env` e, sem ele, o email não é enviado. Limites conhecidos, a resolver antes de usar um servidor de email real: quem souber o email de uma conta pode gastar as 5 tentativas do código ou pedir outro que o substitui, e só há o intervalo de 1 minuto por conta a limitar os envios. Além disso, os tokens emitidos antes da mudança continuam válidos até expirarem (7 dias), porque os serviços os validam sem consultar o Auth.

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
| realtime | campaigns `GET /api/campaigns/:id/members/:userId` | Papel (mestre ou jogador) de quem mexe no combate |
| realtime | campaigns `GET /api/campaigns/:id` | Nome da campanha e da mesa, copiados quando o mestre liga uma TV |
| realtime | characters `GET /internal/characters`, `PUT /internal/characters/:id/resources/:key` | Ler e gravar os PV das personagens, que vivem na ficha |

Todas as chamadas têm **timeout de 2 s e um retry**. Se o outro serviço não responder, o pedido falha com `503` e uma mensagem clara, em vez de ficar pendurado. As rotas `/internal/*` não passam no gateway (devolve 404), só são acessíveis dentro da rede dos serviços.

### Assíncrona (RabbitMQ)

Exchange `alethea.events` do tipo *topic*. Cada mensagem tem o formato `{ type, at, payload }`.

| Evento | Publicado por | Consumido por | Efeito |
|---|---|---|---|
| `utilizador.registado` | auth | notifications | Aviso de boas-vindas |
| `utilizador.eliminado` | auth | campaigns, characters, dice, notifications, realtime | Cada serviço apaga os dados desse utilizador |
| `combate.atualizado` | realtime | realtime (todas as réplicas) | Cada réplica envia o combate às ligações que tem abertas |
| `combate.tv` | realtime | realtime (todas as réplicas) | Fecha a ligação da TV que o mestre desligou ou cujas opções mudou |
| `personagem.recurso` | characters | realtime (todas as réplicas) | Os PV mudados na ficha aparecem no combate |
| `convite.criado` | campaigns | notifications | Aviso ao convidado com o código da campanha |
| `sessao.agendada` | campaigns | notifications | Aviso a todos os membros |
| `campanha.eliminada` | campaigns | characters, realtime | As fichas da campanha ficam soltas (continuam dos donos); os combates são apagados |
| `membro.removido` | campaigns | characters, realtime | As fichas desse jogador saem da campanha e dos combates (removido pelo mestre ou saiu) |
| `dado.lancado` | dice | notifications, realtime (todas as réplicas) | Aviso aos outros membros da campanha (só lançamentos feitos numa campanha). As TVs da mesa mostram o resultado |

As filas são duráveis e cada serviço tem a sua (`campaigns.utilizadores`, `notifications.eventos`, …). Se um serviço estiver em baixo, as mensagens esperam na fila. As notificações têm um índice único `userId + eventId`, por isso receber o mesmo evento duas vezes não cria avisos duplicados.

Garantias e limites (`src/lib/events.js` nos serviços Node, `app/lib/events.py` no Dados):

- **Publicação com confirmação** (*publisher confirms*): um evento que o broker não confirme fica pendente e é reenviado quando a ligação volta. Os pendentes ficam em memória (até 1000); se a réplica morrer antes de religar, perdem-se.
- **Consumo:** se o handler falhar (por exemplo, o MongoDB a mudar de primário), a mensagem volta à fila **uma vez**; se falhar de novo, é descartada e fica registada nos logs, para uma mensagem estragada não bloquear a fila. Não há *dead letter queue*.
- No Swarm, **cada serviço tem o seu utilizador no RabbitMQ** e só pode publicar os seus próprios eventos (permissões de tópico: o Auth só `utilizador.*`, o Dados só `dado.*`…). Um serviço comprometido não consegue forjar, por exemplo, um `utilizador.eliminado`.

## Mesa de combate: concorrência e tempo real

Várias pessoas escrevem no mesmo combate ao mesmo tempo, por réplicas diferentes. Cada escrita leva a `versao` que o cliente leu; o serviço bloqueia a linha do combate (`SELECT … FOR UPDATE`), compara as versões e responde `409` se alguém escreveu entretanto. Assim ninguém apaga uma alteração sem a ver.

- **Os PV das personagens ficam na ficha** (serviço Personagens). O combate guarda uma cópia, atualizada em cada leitura; com o Personagens em baixo, mostra os últimos PV conhecidos. O dano numa ficha grava-se antes de fechar a transação: se o Personagens falhar, nada muda.
- **O servidor filtra por papel.** Os jogadores não recebem combatentes escondidos nem os PV exatos dos inimigos, só um estado aproximado (`ileso`, `ferido`, `critico`, `caido`).

### WebSocket

`GET /api/combates/ws` só envia: as escritas entram pela API REST, com as mesmas permissões e a mesma validação.

1. O cliente liga-se e manda `{ token, campaignId }` na primeira mensagem. O token não vai no URL porque o gateway regista os URLs.
2. Recebe `{ tipo: "combate", combate }` ao entrar e a cada mudança, sempre com o combate inteiro (ou `null`), filtrado pelo seu papel. Quem perde uma mensagem fica certo com a seguinte.
3. Uma escrita avisa logo as ligações da própria réplica e publica `combate.atualizado`. Cada réplica tem uma **fila exclusiva** e temporária (`realtime.difusao.<uuid>`), por isso todas recebem o evento. Se o RabbitMQ estiver em baixo, quem está noutra réplica só vê a mudança quando a ligação voltar ou com um `GET`.
4. O serviço envia um *ping* a cada 25 s e o gateway tem 60 s de limite nesta rota.

| Código de fecho | Motivo | O cliente deve |
|---|---|---|
| 4401 | Token em falta, inválido ou expirado | Iniciar sessão |
| 4403 | Não é (ou deixou de ser) da campanha | Parar |
| 4503, 1012, 1006 | Serviço indisponível, a reiniciar ou sem rede | Voltar a ligar, com espera crescente |

`node infra/scripts/medir-latencia.mjs` mede o tempo do pedido até à chegada a todas as ligações. Medido a 30/12/2026 em docker compose, com 2 réplicas, 20 ligações e 50 mudanças: mediana 13 ms, p95 39 ms (RNF04: < 1 s).

### Vista TV

A TV não tem sessão nem teclado, por isso o emparelhamento segue o *device authorization grant* (RFC 8628):

1. A TV abre `/tv` e pede um código (`POST /api/combates/tvs`). Recebe 4 algarismos, válidos 10 minutos, e um token opaco de 256 bits.
2. O mestre escreve o código na app e escolhe o que aparece. O serviço confirma no Campanhas que é mestre e associa a TV à campanha. O código deixa de servir.
3. A TV, que pergunta pelo estado a cada 2 s, liga-se ao WebSocket com `{tv: token}`.

O token só lê aquela mesa, durante 12 horas, e não é aceite em mais nenhuma rota. Na base de dados fica só o resumo SHA-256. A TV vê o mesmo que um jogador sem personagem; os PV dos inimigos só são enviados se o mestre o permitir. Quem aprova é sempre o mestre: adivinhar um código não dá acesso a nenhuma mesa. O número de TVs à espera é limitado (500) e o gateway limita os pedidos por IP.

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
- balanceamento pelo VIP do Swarm: o nome de cada serviço resolve para um IP virtual, e o Swarm (IPVS) reparte as ligações pelas réplicas e retira logo as que morrem ou falham o healthcheck;
- bloqueio de `/internal/*`.

## Logs e observabilidade

**Estratégia:** cada serviço escreve **um evento JSON por linha** no stdout. O Docker guarda-o, o **Grafana Alloy** (um por nó do Swarm) recolhe os logs de todos os contentores e envia-os para o **Loki**, e o **Grafana** mostra-os num painel já configurado (`Alethea · Logs`).

| Decisão | Porquê |
|---|---|
| JSON estruturado (pino nos serviços Node, formato igual em Python) | Pesquisável por campo (`service`, `level`, `requestId`, `status`, `responseTime`) em vez de texto livre |
| Escrever só no stdout | Os serviços não sabem onde os logs vão parar (12-factor). Mudar de Loki para outra ferramenta não muda o código |
| `X-Request-Id` gerado no gateway e propagado | Um pedido que passa por gateway → Dados → Personagens → Campanhas encontra-se em todos com o mesmo id (campo *X-Request-Id* do painel) |
| Etiquetas `service` e `task` (réplica) no Loki | Ver os logs de um serviço inteiro ou só de uma réplica, mesmo depois de o Swarm a ter substituído |
| Níveis: `info` para pedidos e eventos, `warn` para falhas recuperáveis (broker a religar, base de dados a mudar de primário), `error` para erros inesperados | O gráfico *Avisos e erros* mostra uma falha a acontecer e a recuperar |
| Sem dados sensíveis | O pino redige `password` e o cabeçalho `Authorization`; os corpos das respostas (onde vai o token) não são registados |
| `/health` e `/live` fora dos logs | O healthcheck corre a cada 10 s e só faria ruído |
| Retenção de 7 dias no Loki; rotação de 10 MB × 3 nos ficheiros do Docker | O disco não enche |

Também se usa:

- **Swagger/OpenAPI** em `/api/<serviço>/docs`;
- a página de estado do HAProxy (porta 8404), que mostra que nó do PostgreSQL é o primário e que nós do RabbitMQ estão vivos;
- `patronictl list`, `rs.status()` e `rabbitmqctl cluster_status`, usados pelos scripts de demonstração.

## Deploy e disponibilidade

### Desenvolvimento

`infra/docker-compose.yml` levanta tudo numa máquina com uma instância de cada coisa: gateway, os 6 serviços, 4 PostgreSQL, 2 MongoDB e RabbitMQ. É simples e arranca depressa; não pretende ser tolerante a falhas.

### Docker Swarm

`./infra/scripts/deploy-swarm.sh` inicia o Swarm (se for preciso) e um registo local de imagens. Também gera as chaves JWT e, na primeira vez, palavras-passe aleatórias (`infra/secrets/swarm.env`, fora do Git). Depois constrói as imagens e faz o deploy de `infra/stack.yml`.

| Camada | Componente | Réplicas / nós |
|---|---|---|
| Entrada | gateway (Nginx) | 2, publicado no *routing mesh* |
| Serviços | auth, campaigns, characters, notifications, realtime | 2 cada |
| | dice | 3 (o mais usado durante uma sessão de jogo) |
| Proxy interno | HAProxy | 2 |
| Dados | PostgreSQL com Patroni | 3 nós (1 primário + 2 réplicas em streaming) |
| | etcd (coordenação do Patroni) | 3 nós |
| | MongoDB | *replica set* `rs0` de 3 nós |
| Mensagens | RabbitMQ | cluster de 3 nós, filas *quorum* |
| Logs | Loki · Grafana · Alloy | 1 · 1 · 1 por nó |

### Alta disponibilidade: análise de pontos únicos de falha

O enunciado pede a análise da arquitetura completa: ponto de entrada, serviços e tudo aquilo de que dependem.

| Componente | O que acontece se falhar | Porque não é SPOF |
|---|---|---|
| **Ponto de entrada** | O cliente usa sempre a mesma porta | A porta é publicada no *routing mesh*: **qualquer nó** do Swarm a aceita e envia-a para uma réplica viva do gateway. Há 2 réplicas, e o Swarm deixa de lhes enviar tráfego se o healthcheck falhar |
| **Gateway** | Uma réplica morre | A outra continua. O Swarm cria uma nova (`restart_policy: any`) |
| **Serviços** | Uma réplica morre | O Swarm retira-a do VIP do serviço e os pedidos seguintes vão para as réplicas vivas. Os serviços não guardam estado em memória: o JWT está no cliente e os dados nas bases de dados. Um pedido que estivesse a ser tratado nessa réplica no momento exato falha (não houve nenhum na demonstração) |
| **PostgreSQL** | O primário cai | O **Patroni** guarda a liderança no etcd com TTL de 12 s. Se o primário a deixar de renovar, ou a entregar ao parar, uma réplica é promovida. O HAProxy pergunta a cada nó `GET /primary` a cada segundo e passa a enviar ligações para o novo primário. O antigo volta como réplica (`pg_rewind`) |
| **etcd** | Um nó cai | O etcd precisa de maioria (2 de 3) e continua |
| **MongoDB** | O primário cai | O *replica set* elege outro em segundos. O driver (mongoose) conhece os 3 nós e segue o primário sozinho |
| **RabbitMQ** | Um nó cai | As filas são **quorum** (Raft, replicadas nos 3 nós) e continuam com 2 de 3. Os serviços voltam a ligar-se pelo proxy a outro nó: refazem as subscrições e enviam os eventos que ficaram pendentes (`src/lib/events.js`, com testes) |
| **Proxy interno** | Uma réplica morre | Há 2, atrás do VIP do Swarm |
| **Serviço chamado por outro** (ex.: Dados → Personagens) | Não responde | `callService` com timeout de 2 s e 1 retry; o pedido falha com `503` e uma mensagem clara em vez de ficar pendurado |
| **Consumidor de eventos** | Está em baixo | As mensagens esperam na fila durável até ele voltar |
| **Loki / Grafana** | Caem | Não estão no caminho dos pedidos: a aplicação continua a funcionar. O Swarm volta a arrancá-los; os logs ficam nos ficheiros do Docker até o Alloy os voltar a enviar |
| **Nó do Swarm** (máquina) | Cai | Com vários nós, o Swarm recria as réplicas dos serviços e do gateway noutro (`placement: spread`). Os nós de dados ficam presos à sua máquina (labels `alethea.dados1..3`), para não arrancarem noutra com o volume vazio: os clusters continuam com 2 de 3 até a máquina voltar |

Para a falha não se transformar numa avaria maior:

- **liveness ≠ readiness:**
  - o healthcheck do Docker usa `/live`, que só confirma que o processo responde;
  - o `/health` também verifica a base de dados.
  
  Assim, enquanto o PostgreSQL muda de primário, o Swarm não mata réplicas sãs dos serviços.
- **Ligações que não ficam penduradas:**
  - keepalive TCP, `tcp_user_timeout` e `statement_timeout` no Python;
  - `keepAlive` e `query_timeout` no Node;
  - tempo limite e heartbeats AMQP na ligação ao RabbitMQ.
  
  Sem isto, uma réplica ficava com o pool esgotado depois de um failover. Isto foi encontrado nos testes de falha.
- **Arranque tolerante:** a migração inicial e a ligação ao broker tentam de novo em vez de terminar, para o Swarm não marcar uma atualização como falhada só porque a base de dados está a mudar de primário.
- **Atualizações sem paragem:** `order: start-first`, uma réplica de cada vez, com **rollback automático** se a nova versão falhar.

**Resultados medidos** com `infra/scripts/demo-falha.sh`, no Swarm de um nó:

| Falha | Pedidos com sucesso / falhados |
|---|---|
| Matar uma réplica do Campanhas | 35 / 0 |
| Matar uma réplica do gateway | 35 / 0 |
| Desligar o primário do PostgreSQL (escritas de lançamentos) | 101 / 1 |
| Desligar o primário do MongoDB (leitura de fichas) | 74 / 0 |
| Desligar um nó do RabbitMQ (lançamentos que publicam eventos) | 43 / 0 |

**Limitações assumidas:**

- **Uma só máquina.** Na demonstração o Swarm tem um nó, por isso a própria máquina é um ponto único de falha. O `stack.yml` está pronto para vários nós (`docker swarm join`): o routing mesh, o `spread` e a replicação das bases de dados é que garantem a tolerância nesse caso.
- **Clusters partilhados.** As bases de dados ficam num cluster PostgreSQL e num *replica set* MongoDB partilhados, para não ter 15 contentores de bases de dados num portátil. O padrão *database per service* mantém-se ao nível lógico: cada serviço tem a sua base de dados e o seu utilizador, e não tem permissão para ligar às dos outros (`REVOKE CONNECT … FROM PUBLIC`). Richardson descreve esta variante como *database-per-service* com servidor partilhado.
- **Escritas durante um failover do PostgreSQL.** Uma escrita que apanhe o momento exato da troca de primário pode falhar (foi 1 em 102 no teste). O cliente recebe um erro e pode repetir.
- **Loki com uma instância.** É observabilidade, não está no caminho crítico.
- **Palavras-passe do PostgreSQL.** As roles são criadas no primeiro arranque do cluster (`post-bootstrap.sh`); mudar uma password em `swarm.env` depois disso exige um `ALTER ROLE` à mão. As do MongoDB e do RabbitMQ são atualizadas a cada deploy pelos jobs `mongo-init` e `rabbitmq-init`.
- **Nome do stack.** A recolha de logs (Alloy) assume que o stack se chama `alethea`.

### Segurança do stack

- **Redes separadas.** `edge` (gateway e serviços), `dados` (serviços, proxy, MongoDB, RabbitMQ), `pg` (proxy, PostgreSQL, etcd) e `logs` (Alloy, Loki, Grafana). O gateway não chega a nenhuma base de dados, e os serviços só chegam ao PostgreSQL pelo `proxy:5432`, nunca à API do Patroni nem ao etcd.
- **Um utilizador por serviço** no PostgreSQL, no MongoDB e no RabbitMQ, cada um só com acesso ao que é seu. No RabbitMQ isto inclui as permissões de tópico: cada serviço só publica os seus eventos.
- **Segredos.** As chaves JWT, o keyfile do MongoDB e as palavras-passe do root do MongoDB, do Grafana e dos utilizadores do RabbitMQ são Docker secrets (ficheiros em `/run/secrets`, cifrados no Raft do Swarm). Todas as palavras-passe são geradas pelo `deploy-swarm.sh` em `infra/secrets/` (fora do Git), incluindo a da conta usada nas demonstrações.
- **Painéis com login.** A API do Patroni pede autenticação para tudo o que muda o cluster (os `GET` de saúde, usados pelo HAProxy, continuam abertos). A página de estado do HAProxy, o Grafana e o painel do RabbitMQ pedem login.
- **Registo de imagens** só em `127.0.0.1:5000`. Com vários nós, deve passar a um registo com TLS e autenticação.

Riscos aceites, por serem um projeto académico num só nó:

- O **Alloy** monta o socket do Docker para ler os logs. O `:ro` não limita a API, por isso quem controlar o Alloy controla o nó. O Alloy não partilha nenhuma rede com os serviços e a sua interface só escuta em `localhost`.
- Algumas palavras-passe vão em **variáveis de ambiente** (URLs de ligação dos serviços, replicação do Patroni, cookie do RabbitMQ), visíveis com `docker service inspect`. Só quem já é gestor do Swarm as vê.
- O cabeçalho **`X-Instance`** expõe o id do contentor que respondeu. Existe para a demonstração de escala; em produção seria retirado no gateway.

### Escalabilidade

Os serviços não guardam estado em memória, por isso escalar não exige mudar nada:

```bash
docker service scale alethea_dice=6     # ou: ./infra/scripts/demo-escala.sh dice 6
```

O gateway resolve o nome do serviço no DNS do Docker a cada pedido (`resolver 127.0.0.11 valid=10s`), por isso as réplicas novas entram logo na distribuição. Cada resposta traz o cabeçalho `X-Instance` com a réplica que respondeu; a demonstração mostra 30 pedidos repartidos 10/10/10 com 3 réplicas e 5/5/5/5/5/5 com 6.

Os limites de recursos (`cpus: 0.5`, `memory: 256M` por réplica) evitam que uma réplica com problemas afete as outras e tornam previsível quantas réplicas cabem num nó.

## Padrões de microserviços aplicados

| Padrão | Onde | Porquê |
|---|---|---|
| **Decompose by business capability** | 6 serviços: contas, campanhas, personagens, dados, notificações, combate | Cada um muda por razões diferentes e tem dados próprios |
| **Database per service** | Uma base de dados e um utilizador por serviço | Nenhum serviço depende do esquema de outro; MongoDB onde a forma dos dados varia (fichas) |
| **API Gateway** | Nginx | Um único ponto de entrada: routing, rate limit, `X-Request-Id` e bloqueio de rotas internas |
| **Access token (JWT)** | Auth assina com RS256; os outros validam com a chave pública | Sem chamada ao Auth em cada pedido: menos latência e menos acoplamento |
| **Remote procedure invocation (REST síncrono)** | Convites, ser membro, ler a ficha para lançar dados | Quando a resposta é precisa para responder ao utilizador |
| **Messaging / publish-subscribe** | Exchange *topic* `alethea.events` | Avisos e limpezas não atrasam o pedido original nem falham por o outro serviço estar em baixo |
| **Event-driven consistency** (em vez de transações distribuídas) | `utilizador.eliminado`, `campanha.eliminada`, `membro.removido` | Cada serviço limpa os seus dados; consistência eventual |
| **Idempotent consumer** | Notificações com índice único `userId + eventId` | Receber o mesmo evento duas vezes não duplica avisos |
| **Timeout e retry** | `callService` (2 s, 1 retry) | Uma dependência lenta não prende a réplica |
| **Health check API** | `/live` (liveness) e `/health` (readiness) | O Swarm sabe quando substituir uma réplica |
| **Service discovery** (do lado do servidor) | DNS e VIP do Swarm | Os serviços chamam-se pelo nome; as réplicas entram e saem sozinhas |
| **Log aggregation** e **distributed tracing** simples | Loki + `X-Request-Id` | Seguir um pedido por vários serviços |
| **Externalized configuration** | Variáveis de ambiente, Docker secrets e configs | A mesma imagem corre em desenvolvimento e no Swarm |
| **GraphQL como API composition** | `/api/characters/graphql` | Cada cliente pede só a parte da ficha de que precisa |

## Requisitos não funcionais

| Requisito | Meta | Como a arquitetura responde |
|---|---|---|
| **Alta disponibilidade** | Sem SPOF; a falha de uma réplica ou de um nó de dados não interrompe o serviço | 2+ réplicas, clusters de 3 nós, proxy interno com 2 réplicas, routing mesh (ver a análise acima) |
| **Escalabilidade** | Aumentar ou reduzir réplicas sem mudar configuração | Serviços sem estado; `docker service scale`; o gateway resolve o DNS a cada pedido |
| **Fiabilidade** | Pedidos e eventos sobrevivem à falha de um componente | Filas quorum duráveis, mensagens persistentes com confirmação do broker, eventos pendentes reenviados ao religar, réplicas retiradas do balanceamento ao falhar, rollback automático nas atualizações (limites na secção de eventos) |
| **Observabilidade** | Perceber o que aconteceu num pedido ou numa falha | Logs JSON centralizados no Loki, `X-Request-Id`, painel com volume e avisos/erros por serviço, healthchecks |
| **Desempenho** | Resposta média abaixo de 200 ms | Validação local do JWT, GraphQL para pedir só o necessário, índices nas bases de dados (a coleção Postman mediu 73 ms de média no Swarm) |
| **Segurança** | Só quem deve acede aos dados | JWT RS256, permissões por papel, rotas `/internal` bloqueadas no gateway, um utilizador de BD e de RabbitMQ por serviço, redes separadas no Swarm, palavras-passe geradas e fora do Git, Docker secrets, rate limit (ver "Segurança do stack") |
| **Manutenção** | Mudar um serviço sem mexer nos outros | Camadas iguais em todos (routes → controllers → services → models), contratos HTTP/JSON e eventos, testes por serviço e CI |

## Testes

| Serviço | Ferramenta | O que cobre |
|---|---|---|
| auth | vitest | Registo, login, emails duplicados, eliminação com evento, recuperação da palavra-passe |
| campaigns | vitest | Código de entrada, papéis de mestre e jogador, convites, eventos; religação ao RabbitMQ (perda de ligação, eventos pendentes, ligação que não responde) |
| characters | vitest | Consultas GraphQL da Home e do serviço Dados, eventos de campanha |
| dice | pytest | Parser (vantagem, desvantagem, limites, expressões inválidas) e lançamentos a partir da ficha |
| notifications | vitest | Destinatários de cada evento e limpeza ao eliminar a conta |
| realtime | vitest | Ordem de iniciativa, turnos e rondas, permissões, o que cada papel vê, versões, limpeza por eventos, WebSocket (entrada, difusão, expulsão, *ping*) |
| API inteira | Newman (coleção Postman) | 113 pedidos e 137 verificações de ponta a ponta, através do gateway |
| Tolerância a falhas | `demo-falha.sh`, `demo-escala.sh` | Falha de réplicas, gateway, primário do PostgreSQL e do MongoDB, nó do RabbitMQ; escala |

O CI (`.github/workflows/ci.yml`) faz o seguinte em cada push e pull request:

- corre o typecheck, o lint e todos os testes;
- constrói as 8 imagens;
- valida o compose e o stack;
- levanta o backend com docker compose e corre a coleção Postman inteira.
