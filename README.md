<div align="center">

# Alethea

**Uma mesa. Infinitas histórias.**

App para acompanhar sessões de RPG de mesa sem tirar a atenção da aventura:
campanhas, fichas de personagem, dados, notas e avisos da mesa, em qualquer sistema de jogo.

![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo)
![React Native](https://img.shields.io/badge/React%20Native-TypeScript-61DAFB?logo=react)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js)
![Python](https://img.shields.io/badge/Python-FastAPI-009688?logo=fastapi)
![Docker Swarm](https://img.shields.io/badge/Docker-Swarm-2496ED?logo=docker)

</div>

---

## Sobre o projeto

A Alethea é desenvolvida em duas unidades curriculares da Licenciatura em Tecnologias e Desenvolvimento Web (ESMAD), que partilham este repositório:

| Unidade curricular | O que cobre | Onde está |
|---|---|---|
| **Computação Móvel e Ubíqua (CMU)** | App móvel em React Native (Expo), vista TV da mesa e notificações | [`apps/mobile`](apps/mobile) |
| **Serviços e Interfaces para a Cloud (SIC)** | Backend em microserviços, API Gateway, Docker Swarm | [`services`](services), [`gateway`](gateway), [`infra`](infra) |

A app consome a API dos microserviços através de um único ponto de entrada (o gateway). Assim, o mesmo backend serve as duas cadeiras.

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
   ┌──────────┬────────────┼─────────────┬──────────────┐
┌──▼───┐ ┌────▼─────┐ ┌────▼──────┐ ┌────▼───┐ ┌────────▼─────┐
│ Auth │ │Campanhas │ │Personagens│ │ Dados  │ │ Notificações │
│ Node │ │  Node    │ │Node+GraphQL│ │ Python │ │    Node      │
└──┬───┘ └────┬─────┘ └────┬──────┘ └───┬────┘ └──────┬───────┘
 Postgres  Postgres     MongoDB      Postgres       MongoDB
        └────────── eventos assíncronos (RabbitMQ) ──────────┘
```

Mais detalhe em [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md).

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
│   └── notifications/     # Avisos a partir de eventos            · Node + MongoDB
├── gateway/               # Configuração do Nginx (API Gateway)
├── infra/                 # docker-compose (dev) e stack do Docker Swarm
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

O gateway fica em `http://localhost:8080` e o painel do RabbitMQ em `http://localhost:15672`.

| Serviço | Swagger |
|---|---|
| Auth | http://localhost:8080/api/auth/docs |
| Campanhas | http://localhost:8080/api/campaigns/docs |
| Personagens | http://localhost:8080/api/characters/docs (GraphQL em `/api/characters/graphql`) |
| Dados | http://localhost:8080/api/dice/docs |
| Notificações | http://localhost:8080/api/notifications/docs |

Para testar todos os pedidos de uma vez, usa a coleção em [`postman/`](postman).

### Docker Swarm

```bash
./infra/scripts/deploy-swarm.sh
docker stack services alethea
```

O script inicia o Swarm (se for preciso), constrói as imagens, envia-as para um registo local e faz o deploy de `infra/stack.yml`, com 2 réplicas do gateway e de cada serviço e 3 do serviço de dados.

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
