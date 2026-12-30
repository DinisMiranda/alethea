<div align="center">

<img src="docs/media/banner.jpg" alt="Alethea: uma mesa, infinitas histórias" width="100%">

<br><br>

![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo)
![React Native](https://img.shields.io/badge/React%20Native-TypeScript-61DAFB?logo=react)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js)
![Python](https://img.shields.io/badge/Python-FastAPI-009688?logo=fastapi)
![Docker Swarm](https://img.shields.io/badge/Docker-Swarm-2496ED?logo=docker)

</div>

<p align="center">
  App para acompanhar sessões de RPG de mesa sem tirar a atenção da aventura:<br>
  campanhas, fichas de personagem, dados, notas e avisos da mesa, em qualquer sistema de jogo.
</p>

<p align="center">
  <a href="#ver-em-ação">Ver em ação</a> ·
  <a href="#arquitetura">Arquitetura</a> ·
  <a href="#como-correr">Como correr</a> ·
  <a href="#equipa">Equipa</a>
</p>

---

## Sobre o projeto

A Alethea é desenvolvida em duas unidades curriculares da Licenciatura em Tecnologias e Desenvolvimento Web (ESMAD), que partilham este repositório:

| Unidade curricular | O que cobre | Onde está |
|---|---|---|
| **Computação Móvel e Ubíqua (CMU)** | App móvel em React Native (Expo), vista TV da mesa e notificações | [`apps/mobile`](apps/mobile) |
| **Serviços e Interfaces para a Cloud (SIC)** | Backend em microserviços, API Gateway, Docker Swarm | [`services`](services), [`gateway`](gateway), [`infra`](infra) |

A app consome a API dos microserviços através de um único ponto de entrada (o gateway). Assim, o mesmo backend serve as duas cadeiras.

## Ver em ação

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/media/campanhas.gif" alt="Ficha, início e campanhas" width="260"><br><sub><b>À mesa</b> · ficha, início e campanhas (mestre e jogador)</sub></td>
    <td align="center" width="50%"><img src="docs/media/criar-personagem.gif" alt="Criar personagem passo a passo" width="260"><br><sub><b>Nova personagem</b> · atributos, origem, classe e perícias</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/media/ecra-home.jpg" alt="Início" width="18%">
  <img src="docs/media/ecra-ficha.jpg" alt="Ficha de personagem" width="18%">
  <img src="docs/media/ecra-classes.jpg" alt="Escolha de classe" width="18%">
  <img src="docs/media/ecra-notas.jpg" alt="Notas" width="18%">
  <img src="docs/media/ecra-perfil.jpg" alt="Perfil" width="18%">
</p>

<p align="center"><a href="docs/media/demo.mp4"><b>▶ Ver o vídeo completo</b></a> (3 min)</p>

## Arquitetura

```
 ┌──────────────┐   ┌──────────────┐   ┌──────────────────┐
 │ App móvel    │   │ Vista TV     │   │ Postman / Swagger│
 │ (Expo)       │   │ (Expo web)   │   │                  │
 └──────┬───────┘   └──────┬───────┘   └────────┬─────────┘
        └──────────────────┼────────────────────┘
                    ┌──────▼───────┐
                    │ API Gateway  │  Nginx · ×2 réplicas
                    └──────┬───────┘
   ┌──────────┬────────────┼─────────────┬──────────────┬──────────────┐
┌──▼───┐ ┌────▼─────┐ ┌────▼──────┐ ┌────▼───┐ ┌────────▼─────┐ ┌──────▼─────┐
│ Auth │ │Campanhas │ │Personagens│ │ Dados  │ │ Notificações │ │ Tempo real │
│ Node │ │  Node    │ │Node+GraphQL│ │ Python │ │    Node      │ │    Node    │
└──┬───┘ └────┬─────┘ └────┬──────┘ └───┬────┘ └──────┬───────┘ └──────┬─────┘
 Postgres  Postgres     MongoDB      Postgres       MongoDB         Postgres
        └───────────────── eventos assíncronos (RabbitMQ) ─────────────┘
```

No Docker Swarm cada serviço tem 2 ou mais réplicas, e o PostgreSQL (Patroni), o MongoDB e o RabbitMQ são clusters de 3 nós, sem pontos únicos de falha. Mais detalhe em [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) e nos [diagramas de sequência](docs/diagramas-sequencia.md).

## Estrutura do repositório

```
alethea/
├── apps/
│   └── mobile/            # App React Native (Expo Router, TypeScript)
├── packages/
│   └── tokens/            # Tokens do Design System 2 (cores, tipografia, espaço)
├── services/
│   ├── auth/              # Registo, login, JWT, perfis           · Node + PostgreSQL
│   ├── campaigns/         # Campanhas, membros, sessões, notas    · Node + PostgreSQL
│   ├── characters/        # Personagens e fichas (REST + GraphQL) · Node + MongoDB
│   ├── dice/              # Lançamentos, fórmulas, histórico      · Python + PostgreSQL
│   ├── notifications/     # Avisos a partir de eventos            · Node + MongoDB
│   └── realtime/          # Mesa de combate                       · Node + PostgreSQL
├── gateway/               # Configuração do Nginx (API Gateway)
├── infra/                 # docker-compose (dev), stack do Swarm, configs (swarm/) e scripts de deploy e demonstração
├── postman/               # Coleção Postman
└── docs/                  # Arquitetura, decisões e diagramas
```

## Como correr

### Requisitos

- Node.js 22 (`nvm use`)
- Docker e Docker Compose
- Expo Go no telemóvel (ou um emulador Android/iOS)

### Backend

```bash
cp infra/.env.example infra/.env
./infra/scripts/gerar-chaves.sh   # chaves RS256 do JWT (só da primeira vez)
npm run dev:backend
```

O gateway fica em `http://localhost:8080` e o painel do RabbitMQ em `http://localhost:15672`. Os emails da app (recuperar a palavra-passe) ficam no Mailpit, em `http://localhost:8025`. Se a porta 8080 estiver ocupada, define `GATEWAY_PORT` em `infra/.env`.

| Serviço | Swagger |
|---|---|
| Auth | http://localhost:8080/api/auth/docs |
| Campanhas | http://localhost:8080/api/campaigns/docs |
| Personagens | http://localhost:8080/api/characters/docs (GraphQL em `/api/characters/graphql`) |
| Dados | http://localhost:8080/api/dice/docs |
| Notificações | http://localhost:8080/api/notifications/docs |
| Tempo real (combate) | http://localhost:8080/api/combates/docs |

Para testar todos os pedidos de uma vez, usa a coleção em [`postman/`](postman) no Runner do Postman, ou `npm run test:api` (Newman).

### Docker Swarm (alta disponibilidade)

É assim que a aplicação corre na demonstração de SIC: tudo replicado, sem pontos únicos de falha.

**Requisitos:**
- Docker com o Swarm disponível; o Docker Desktop serve.
- Pelo menos 6 GB de memória para o Docker (Settings › Resources).

```bash
./infra/scripts/deploy-swarm.sh
```

O script faz isto sozinho:

1. inicia o Swarm (`docker swarm init`), se ainda não estiver ativo, e um registo local de imagens;
2. gera as chaves JWT e, na primeira vez, palavras-passe aleatórias em `infra/secrets/swarm.env` (fora do Git), incluindo a da conta usada nas demonstrações;
3. constrói as 8 imagens: gateway, os 6 serviços e o PostgreSQL com Patroni;
4. faz o deploy de [`infra/stack.yml`](infra/stack.yml) e espera que todos os serviços fiquem prontos (1 a 3 minutos da primeira vez).

| Endereço | O quê |
|---|---|
| http://localhost:8080 | API (gateway) |
| http://localhost:8080/api/auth/docs (e `campaigns`, `characters`, `combates`, `dice`, `notifications`) | Swagger de cada serviço |
| http://localhost:3001 | Logs centralizados no Grafana (`admin` e `GRAFANA_PASSWORD` de `infra/secrets/swarm.env`) |
| http://localhost:15672 | Painel do RabbitMQ (`alethea` e `RABBITMQ_PASSWORD`) |
| http://localhost:8404 | Estado do proxy interno: o primário do PostgreSQL e os nós do RabbitMQ (`admin` e `PROXY_STATS_PASSWORD`) |

Se alguma porta estiver ocupada, muda-a antes do deploy, por exemplo `GATEWAY_PORT=8088 RABBITMQ_UI_PORT=15673 ./infra/scripts/deploy-swarm.sh`. O docker-compose de desenvolvimento também usa a 8080 e a 15672, por isso pára-o (`docker compose -f infra/docker-compose.yml down`) ou muda as portas.

**O que corre:**

| Componente | Réplicas |
|---|---|
| gateway | 2 |
| auth, campaigns, characters, notifications, realtime | 2 cada |
| dice | 3 |
| PostgreSQL (Patroni) + etcd | 3 + 3 |
| MongoDB (replica set) | 3 |
| RabbitMQ (filas quorum) | 3 |
| proxy interno (HAProxy) | 2 |
| Loki, Grafana e Alloy | 1, 1 e 1 por nó |

```bash
docker stack services alethea                 # réplicas de cada serviço
docker service ps alethea_dice                # onde corre cada réplica
docker service logs -f alethea_campaigns      # logs de todas as réplicas de um serviço
```

#### Demonstrações para a defesa

O guião completo da defesa (ordem da demonstração, explicação de cada componente e perguntas prováveis) está em [`docs/defesa.md`](docs/defesa.md).

```bash
# Escala: dice de 3 para 6 réplicas e de volta, a mostrar os pedidos repartidos por todas
./infra/scripts/demo-escala.sh dice 6

# Tolerância a falhas: mata ou desliga um componente enquanto chegam pedidos à API
./infra/scripts/demo-falha.sh servico     # uma réplica do Campanhas
./infra/scripts/demo-falha.sh gateway     # uma réplica do gateway
./infra/scripts/demo-falha.sh postgres    # o primário do PostgreSQL → o Patroni promove uma réplica
./infra/scripts/demo-falha.sh mongo       # o primário do MongoDB → o replica set elege outro
./infra/scripts/demo-falha.sh rabbitmq    # um nó do RabbitMQ → as filas quorum continuam

# Todos os pedidos da API (Postman, pela linha de comandos)
npm run test:api                          # ou API=http://localhost:8088 npm run test:api
```

Se mudaste a porta do gateway, passa-a também aos scripts: `GATEWAY_PORT=8088 ./infra/scripts/demo-escala.sh`.

Durante as demonstrações, o painel do Grafana mostra os avisos a aparecer e a desaparecer. O campo *X-Request-Id* filtra os logs de um pedido em todos os serviços.

#### Desligar

```bash
docker stack rm alethea          # pára tudo (os volumes com os dados ficam)
docker volume prune              # apaga também os dados, se quiseres começar do zero
docker swarm leave --force       # sai do Swarm
```

Os detalhes ficam noutros documentos:

- a análise de pontos únicos de falha, os padrões e os requisitos não funcionais estão em [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md);
- os diagramas de sequência estão em [`docs/diagramas-sequencia.md`](docs/diagramas-sequencia.md).

### App

```bash
npm install
npm run mobile
```

Lê o QR code com a Expo Go. Para apontar a app para outro backend, define `EXPO_PUBLIC_API_URL` em `apps/mobile/.env`.

## Design

O design vem do Figma do projeto (Design System 2). Os tokens de cor, tipografia, espaço e raios estão em [`packages/tokens`](packages/tokens), e a app só usa esses tokens: nunca cores escritas à mão.

## Equipa

| | CMU | SIC |
|---|:-:|:-:|
| Dinis Miranda | ✓ | ✓ |
| Diana Teles | ✓ | ✓ |
| Emanuel Gomes | ✓ | |

## Contribuir

As regras de branches e commits estão em [`CONTRIBUTING.md`](CONTRIBUTING.md).

---

<sub>Projeto académico · ESMAD · 2026/27. Todos os direitos reservados aos autores.</sub>
