# Diagramas de sequência

Operações principais da Alethea, do pedido do cliente até à resposta. Os diagramas estão em Mermaid (o GitHub desenha-os; para o relatório, exporta-os em [mermaid.live](https://mermaid.live)).

Convenções:

- **Gateway** é o Nginx (2 réplicas). Cada pedido recebe um `X-Request-Id`, que segue para os serviços e aparece em todos os logs.
- Os serviços validam o JWT **localmente**, com a chave pública RS256: não há chamada ao Auth para isso.
- **Proxy** é o HAProxy interno, que liga ao primário atual do PostgreSQL e aos nós vivos do RabbitMQ.
- As setas a tracejado são respostas; as de `-)` são mensagens assíncronas (eventos no RabbitMQ).

## 1. Registo e autenticação (JWT)

```mermaid
sequenceDiagram
    autonumber
    actor U as Utilizador
    participant GW as Gateway
    participant A as Auth
    participant PG as PostgreSQL (auth)
    participant MQ as RabbitMQ
    participant N as Notificações
    participant MG as MongoDB (notifications)

    U->>GW: POST /api/auth/register {username, email, password}
    GW->>A: encaminha (+ X-Request-Id)
    A->>A: valida (zod) e calcula hash bcrypt
    A->>PG: INSERT users
    PG-->>A: utilizador criado
    A-)MQ: utilizador.registado {userId}
    A-->>GW: 201 {user, accessToken}
    GW-->>U: 201
    MQ-)N: utilizador.registado
    N->>MG: insere aviso "Bem-vindo" (índice único userId + eventId)

    U->>GW: POST /api/auth/login {email, password}
    GW->>A: encaminha
    A->>PG: SELECT user WHERE email
    A->>A: compara hash e assina JWT RS256 (chave privada)
    A-->>GW: 200 {accessToken}
    GW-->>U: 200
```

## 2. Criar campanha e convidar um jogador

```mermaid
sequenceDiagram
    autonumber
    actor M as Mestre
    participant GW as Gateway
    participant C as Campanhas
    participant A as Auth
    participant PG as PostgreSQL (campaigns)
    participant MQ as RabbitMQ
    participant N as Notificações

    M->>GW: POST /api/campaigns {name, system} + Bearer JWT
    GW->>C: encaminha
    C->>C: valida JWT (chave pública) e corpo
    C->>PG: INSERT campaign + membro (papel mestre) + código de entrada
    C-->>GW: 201 {id, joinCode}
    GW-->>M: 201

    M->>GW: POST /api/campaigns/{id}/invites {username}
    GW->>C: encaminha
    C->>PG: confirma que quem pede é mestre
    C->>A: GET /api/users/by-username/{username} (timeout 2 s, 1 retry)
    alt utilizador existe
        A-->>C: 200 {id}
        C->>PG: INSERT invite
        C-)MQ: convite.criado {userId, campaignId, joinCode}
        C-->>GW: 201
        MQ-)N: convite.criado
        N->>N: guarda aviso para o convidado
    else não existe
        A-->>C: 404
        C-->>GW: 404 "Utilizador não encontrado"
    else Auth não responde
        C-->>GW: 503 "Serviço indisponível"
    end
    GW-->>M: resposta
```

## 3. Entrar numa campanha com código

```mermaid
sequenceDiagram
    autonumber
    actor J as Jogador
    participant GW as Gateway
    participant C as Campanhas
    participant PG as PostgreSQL (campaigns)

    J->>GW: POST /api/campaigns/join {code} + JWT
    GW->>C: encaminha
    C->>PG: SELECT campaign WHERE join_code
    alt código válido e ainda não é membro
        C->>PG: INSERT membro (papel jogador)
        C-->>GW: 200 {campaign}
    else código inválido
        C-->>GW: 404
    else já é membro
        C-->>GW: 409
    end
    GW-->>J: resposta
```

## 4. Criar personagem numa campanha

```mermaid
sequenceDiagram
    autonumber
    actor J as Jogador
    participant GW as Gateway
    participant P as Personagens
    participant C as Campanhas
    participant MG as MongoDB (characters)

    J->>GW: POST /api/characters {name, system, campaignId, atributos, origem, classe, perícias}
    GW->>P: encaminha
    P->>P: valida JWT e a ficha (zod)
    P->>C: GET /api/campaigns/{id}/members/{userId}
    alt é membro
        C-->>P: 200
        P->>MG: insertOne(ficha)
        Note over MG: replica set: a escrita vai para o primário<br/>e é replicada para os 2 secundários
        P-->>GW: 201 {character}
    else não é membro
        C-->>P: 404
        P-->>GW: 403
    end
    GW-->>J: resposta
```

## 5. Consultar a ficha (REST e GraphQL)

```mermaid
sequenceDiagram
    autonumber
    actor U as Utilizador (app)
    participant GW as Gateway
    participant P as Personagens
    participant MG as MongoDB (characters)

    U->>GW: POST /api/characters/graphql<br/>{ characters { id name avatarUrl } }
    GW->>P: encaminha
    P->>MG: find({ ownerId }) só com os campos pedidos
    P-->>U: 200 { data: { characters: [...] } }

    U->>GW: GET /api/characters/{id}
    GW->>P: encaminha
    P->>MG: findById
    alt não existe
        P-->>U: 404
    else dono
        P-->>U: 200 ficha completa
    else membro da campanha da ficha
        P->>P: confirma no Campanhas que é membro
        P-->>U: 200 vista para os outros membros
    else
        P-->>U: 403
    end
```

## 6. Lançar dados a partir da ficha, numa campanha

```mermaid
sequenceDiagram
    autonumber
    actor J as Jogador
    participant GW as Gateway
    participant D as Dados (Python)
    participant C as Campanhas
    participant P as Personagens
    participant PG as PostgreSQL (dice)
    participant MQ as RabbitMQ
    participant N as Notificações

    J->>GW: POST /api/dice/rolls {characterId, atributo, pericia, campaignId}
    GW->>D: encaminha (réplica escolhida pelo Swarm)
    D->>C: GET /api/campaigns/{id}/members/{userId}
    C-->>D: 200 (é membro)
    D->>P: POST /api/characters/graphql<br/>{ character { attribute(nome) skill(nome) { bonus } } }
    P-->>D: valor do atributo e bónus da perícia
    D->>D: monta a expressão (ex.: 3d20kh1+5) e lança
    D->>PG: INSERT roll
    D-)MQ: dado.lancado {campaignId, userId, total}
    D-->>GW: 201 {rolls, total}
    GW-->>J: 201
    MQ-)N: dado.lancado
    N->>C: GET /internal/campaigns/{id}/members
    C-->>N: [userIds]
    N->>N: avisa os outros membros (não quem lançou)
```

## 7. Agendar sessão e confirmar presença

```mermaid
sequenceDiagram
    autonumber
    actor M as Mestre
    actor J as Jogador
    participant GW as Gateway
    participant C as Campanhas
    participant PG as PostgreSQL (campaigns)
    participant MQ as RabbitMQ
    participant N as Notificações

    M->>GW: POST /api/campaigns/{id}/sessions {title, scheduledAt}
    GW->>C: encaminha
    C->>PG: confirma papel mestre, INSERT session
    C-)MQ: sessao.agendada {campaignId, sessionId, title}
    C-->>M: 201
    MQ-)N: sessao.agendada
    N->>C: GET /internal/campaigns/{id}/members
    N->>N: um aviso por membro

    J->>GW: PUT /api/sessions/{sid}/attendance {status: "presente"}
    GW->>C: encaminha
    C->>PG: confirma que é membro, UPSERT attendance
    C-->>J: 200
```

## 8. Gerir notas

```mermaid
sequenceDiagram
    autonumber
    actor U as Utilizador
    participant GW as Gateway
    participant C as Campanhas
    participant PG as PostgreSQL (campaigns)

    U->>GW: POST /api/notes {title, body, campaignId?}
    GW->>C: encaminha
    C->>PG: se tiver campanha, confirma que é membro, e faz INSERT note
    C-->>U: 201
    U->>GW: PATCH /api/notes/{id}
    GW->>C: encaminha
    C->>PG: confirma autor, UPDATE
    C-->>U: 200
    U->>GW: DELETE /api/notes/{id}
    GW->>C: encaminha
    C->>PG: confirma autor, DELETE
    C-->>U: 204
```

## 9. Eliminar a conta (consistência entre serviços por eventos)

```mermaid
sequenceDiagram
    autonumber
    actor U as Utilizador
    participant GW as Gateway
    participant A as Auth
    participant MQ as RabbitMQ
    participant C as Campanhas
    participant P as Personagens
    participant N as Notificações
    participant D as Dados
    participant T as Tempo real

    U->>GW: DELETE /api/users/me
    GW->>A: encaminha
    A->>A: DELETE user
    A-)MQ: utilizador.eliminado {userId}
    A-->>U: 204
    par cada serviço tem a sua fila
        MQ-)C: utilizador.eliminado
        C->>C: apaga campanhas de que é mestre, membros, notas
    and
        MQ-)P: utilizador.eliminado
        P->>P: apaga as fichas
    and
        MQ-)N: utilizador.eliminado
        N->>N: apaga os avisos
    and
        MQ-)D: utilizador.eliminado
        D->>D: apaga lançamentos e fórmulas
    and
        MQ-)T: utilizador.eliminado
        T->>T: apaga os combates de que é mestre e tira as suas fichas dos outros
    end
    Note over MQ: se um serviço estiver em baixo, a mensagem<br/>espera na fila quorum até ele voltar
```

## 10. Falha de uma réplica de um serviço

```mermaid
sequenceDiagram
    autonumber
    actor U as Utilizador
    participant GW as Gateway (Nginx)
    participant C1 as Campanhas · réplica 1
    participant C2 as Campanhas · réplica 2
    participant SW as Swarm

    U->>GW: GET /api/campaigns
    GW->>C1: proxy_pass (VIP do serviço)
    C1-->>GW: 200
    Note over C1: a réplica 1 morre
    SW->>SW: tarefa terminou: retira C1 do VIP
    U->>GW: GET /api/campaigns
    GW->>C2: proxy_pass (o VIP só tem C2)
    C2-->>GW: 200
    GW-->>U: 200
    SW->>C1: cria uma réplica nova (restart_policy) e volta a pô-la no VIP
```

## 11. Falha do primário do PostgreSQL (failover)

```mermaid
sequenceDiagram
    autonumber
    participant D as Dados
    participant HP as Proxy (HAProxy)
    participant P1 as postgres-1 (primário)
    participant P2 as postgres-2 (réplica)
    participant P3 as postgres-3 (réplica)
    participant E as etcd (3 nós)

    D->>HP: INSERT roll
    HP->>P1: encaminha (GET /primary em P1 → 200)
    P1--xP1: falha
    loop a cada 2 s
        P2->>E: a liderança ainda é de postgres-1?
    end
    Note over E: o primário deixa de renovar a chave<br/>(ou entrega-a ao parar) e ela expira em até 12 s
    P2->>E: adquire a liderança
    P2->>P2: promove-se a primário
    P3->>P2: passa a replicar do novo primário
    HP->>P2: GET /primary → 200 (P1 marcado em baixo)
    D->>HP: nova ligação (pool com keepalive e novas tentativas)
    HP->>P2: encaminha
    P2-->>D: OK
    Note over P1: quando volta, junta-se como réplica (pg_rewind)
```

## 9. Mesa de combate: dano numa personagem

```mermaid
sequenceDiagram
    autonumber
    actor J as Mestre ou dono da ficha
    participant GW as Gateway
    participant R as Tempo real
    participant C as Campanhas
    participant P as Personagens
    participant PG as PostgreSQL (realtime)

    J->>GW: PATCH /api/combates/{id}/combatentes/{cid} {versao: 4, pvAtual: 5}
    GW->>R: encaminha
    R->>C: GET /api/campaigns/{id}/members/{userId}
    C-->>R: 200 {role}
    R->>PG: BEGIN, SELECT combate FOR UPDATE
    alt a versão já não é a 4
        R->>PG: ROLLBACK
        R-->>J: 409 {details: {versao: 5}}
    else a versão é a mesma
        R->>P: PUT /internal/characters/{id}/resources/pv {campaignId, atual: 5}
        P-->>R: 200 {atual, maximo}
        R->>PG: UPDATE (versao + 1), COMMIT
        R-->>J: 200 combate inteiro, filtrado pelo papel
    end
```
