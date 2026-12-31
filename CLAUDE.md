# Alethea: contexto para o Claude Code

App para acompanhar sessões de RPG de mesa (campanhas, fichas, dados, notas e avisos), em qualquer sistema de jogo.
Projeto académico da ESMAD para duas unidades curriculares que partilham este repositório e o mesmo backend:

- **CMU (Computação Móvel e Ubíqua):** a app em `apps/mobile`. Grupo: Dinis Miranda, Diana Teles, Emanuel Gomes.
- **SIC (Serviços e Interfaces para a Cloud):** microserviços, gateway e Docker Swarm em `services/`, `gateway/` e `infra/`. Grupo: Dinis Miranda, Diana Teles.

Fala comigo em português de Portugal, de forma direta.

## Regras que não se quebram

1. **Cada pessoa faz commits com a sua conta do GitHub.** Usa a identidade do Git já configurada no computador (`git config user.name` e `user.email`) e nunca a de outro elemento do grupo. Se não houver nenhuma, pergunta. A do Dinis é `Dinis Miranda <DinisMiranda@users.noreply.github.com>`. Nada de `Co-Authored-By`, `Generated with`, `Claude-Session` nem qualquer menção a IA nas mensagens de commit, nos PRs ou no código.
2. **Faz commit sempre que terminares uma alteração significativa.** Cada tarefa da divisão do trabalho tem a sua branch e entra em `main` por Pull Request (ver `CONTRIBUTING.md`). Só vão diretas para `main` as correções pequenas e a documentação.
3. **O Figma é só de leitura.** Nunca cries, mudes ou apagues nada no Figma. Se um texto ou um ecrã precisar de mudar lá, diz-me e eu altero à mão.
4. **Cores, tipografia, espaços e raios vêm sempre de `@alethea/tokens`.** Nada de hex escritos à mão nos ecrãs.
5. Não apagues trabalho existente sem perguntar. Antes de mudar algo grande, explica o plano em duas ou três linhas.

## Commits

Conventional Commits em português, com scope:

```
feat(mobile): ecrã da mesa de combate
fix(dice): recusar d7 com 400
docs: atualizar arquitetura
```

Scopes: `mobile`, `tokens`, `auth`, `campaigns`, `characters`, `dice`, `notifications`, `realtime`, `gateway`, `infra`, `postman`, `docs`, `ci`.
Os detalhes estão em `CONTRIBUTING.md`.

## Estrutura

```
apps/mobile/          App Expo SDK 58, React Native 0.88, React 19, TypeScript, Expo Router
packages/tokens/      Design System 2 do Figma: primitivas, temas claro/escuro, tipografia, espaço, raios, motion
services/auth/        Node 22 + Express 5 + PostgreSQL · registo, login, JWT RS256, perfil
services/campaigns/   Node + PostgreSQL · campanhas, membros, código de entrada, convites, sessões, presenças, notas
services/characters/  Node + MongoDB · fichas (REST + GraphQL com Apollo)
services/dice/        Python 3.13 + FastAPI + PostgreSQL · parser de expressões, lançamentos, fórmulas
services/notifications/ Node + MongoDB · avisos gerados por eventos
services/realtime/    Node + PostgreSQL · mesa de combate: iniciativa, turnos, PV e condições (`/api/combates`) e WebSocket
gateway/              Nginx · routing, rate limit, X-Request-Id, bloqueia /internal/
infra/                docker-compose.yml (dev), stack.yml (Swarm), scripts/
postman/              Coleção com todos os pedidos (corre no Runner)
docs/ARQUITETURA.md   Decisões de arquitetura (lê antes de mexer no backend)
```

## Comandos

```bash
npm install                                # raiz (workspaces npm)
cp infra/.env.example infra/.env
./infra/scripts/gerar-chaves.sh            # chaves JWT, só da primeira vez
npm run dev:backend                        # docker compose: gateway em http://localhost:8080
npm run seed:demo                          # conta demo@alethea.pt / alethea123 com campanhas, fichas, notas e dados (-- --reset para recriar)
npm run mobile                             # Expo (define EXPO_PUBLIC_API_URL em apps/mobile/.env com o IP do Mac para testar no telemóvel)

npm run typecheck && npm run lint && npm test   # o mesmo que o CI corre
cd services/dice && pytest -q                    # testes do serviço Python
./infra/scripts/deploy-swarm.sh                  # deploy no Docker Swarm
```

**Verificações automáticas** (`.claude/settings.json` → `.claude/hooks/verificar.sh`): depois de cada edição, o Claude Code verifica a parte do projeto que mudou (eslint e tsc na app, vitest no serviço Node, pytest no Dados); antes de terminar, corre typecheck, lint e todos os testes. Se falhar, tem de corrigir. Precisa de `jq` e, para o Python, de `services/dice/.venv` (`python3.13 -m venv .venv && .venv/bin/pip install -r requirements.txt -r requirements-dev.txt`).

Swagger de cada serviço: `http://localhost:8080/api/<auth|campaigns|characters|combates|dice|notifications>/docs`.
GraphQL: `POST /api/characters/graphql`. Painel do RabbitMQ: `http://localhost:15672`.

## Backend: como está feito

- **Camadas em todos os serviços:** `routes → controllers (validação zod/pydantic) → services (regras, sem HTTP) → models (BD)`. As dependências entram por parâmetro (`createXService({ ... })`) para os testes não precisarem de BD.
- **Autenticação:** o Auth assina JWT RS256 (issuer `alethea-auth`). Os outros serviços validam localmente com a chave pública (`JWT_PUBLIC_KEY_FILE`, Docker secret).
- **Chamadas síncronas:** `src/lib/http.js` → `callService(url, { token, timeoutMs: 2000, retries: 1 })`. Se o outro serviço não responder, devolve 503.
- **Eventos:** exchange `alethea.events` (topic) no RabbitMQ, mensagens `{ type, at, payload }`. Eventos atuais: `utilizador.registado`, `utilizador.eliminado`, `convite.criado`, `sessao.agendada`, `dado.lancado`, `campanha.eliminada`, `membro.removido`, `combate.atualizado`, `combate.tv`, `personagem.recurso`.
- **Logs:** JSON com pino (o serviço Python imita o formato). Nunca registar passwords nem tokens.
- **Novo endpoint:** acrescenta-o também ao `docs/openapi.js` (ou às anotações do FastAPI), à coleção Postman (`postman/`) e a um teste.

## App: como está feita

- **Rotas** em `apps/mobile/src/app`:
  - `(auth)`: entrada, login, registo, recuperar.
  - `(app)`: tabs com a `NavBar` personalizada (`campanhas/`, `personagens/`, `dados.tsx`, `notas/`, `perfil/`), cada pasta com o seu Stack.
- **Componentes base** em `src/components/ui` (exportados em `index.ts`):
  - Texto, layout e entrada: `Text` (variantes `mobile2`), `Rotulo`, `Header`, `Screen`, `TextField`, `SearchBar`.
  - Ações: `Button` (`primario`, `contorno`, `perigo`; tamanhos `l` 65 e `m` 50), `IconButton`.
  - Listas, filtros e modais: `ListRow`, `Segmented`, `Chip`, `ChipRow`, `Sheet` (modal).
- **Componentes da app:** `ArcCard` (arco com estrela), `Hexagono`, `ResultadoDado`, `Ficha` (barras de recurso, cartões), `NotaForm`, `EntrarComCodigo`.
- **Dados:**
  - `src/lib/api.ts`: fetch para `${API_URL}/api…` com o Bearer token.
  - `src/lib/queries.ts`: hooks do React Query e `useApiMutation`, que invalida as chaves no fim.
  - `src/lib/types.ts`: formas das respostas.
  - `src/lib/ligacao.ts`: se o servidor responde (muda com o resultado de cada pedido).
  - As regras dos lançamentos existem em dois sítios: `services/dice/app/services` e `src/lib/dados/local.ts`. Muda as duas.
  - `src/lib/auth.ts`: zustand, sessão no SecureStore.
- **Tema:** `useTheme()` devolve `{ name, colors, setTheme }`; escuro por omissão.
- **Fontes:** Grenze Gotisch (títulos), Afacad Flux (texto), Cinzel Decorative (logótipo).
- **Acessibilidade:** `accessibilityRole` e `accessibilityLabel` nos botões e área de toque de 44 ou mais. O estado (ligado, selecionado, aberto) vai com `{...estado({ … })}` de `src/lib/estadoAcessivel.ts`: a web ignora `accessibilityState`.

## Figma (só leitura)

Ficheiro de design `3rJRdywuubxbZ90s4ExLSl`, página "Prótotipo". A fonte de verdade do design é a página **Design System 2**.
Frames por ecrã (node ids):

| Ecrã | Node | Ecrã | Node |
|---|---|---|---|
| HOME | 661:29156 | C1 Campanhas | 661:29225 |
| C1A Mestre | 661:29318 | C1B Jogador | 661:29399 |
| C2 Criar (sistema) | 661:29485 | C3 Criar (detalhes) | 661:29584 |
| C4 Convidar | 661:29680 | Modal entrar com código | 661:29780 |
| Personagens | 661:40350 | Ficha · perícias | 661:29796 |
| Ficha · ritual / lista | 661:29881 / 661:29990 | Ficha · armas / arma | 661:30083 / 661:30181 |
| Atributos / Origens / Classes / Perícias | 661:31478 / 661:31550 / 661:31629 / 661:31696 | Menu dos Dados v2 | 687:19014 |
| N4 Notas / N5 Nova / N6 Editar | 661:31776 / 661:31867 / 661:31944 | P1 Perfil / P2 Editar | 661:30285 / 661:30376 |
| P3 Sistemas / P4 Notificações | 661:30545 / 661:30632 | P8 Definições | 661:28968 |
| P9 a P12, Terminar sessão | 661:30985, 661:31084, 661:31186, 661:31273, 661:31372 | TV T1 a T5 | 698:20332 a 698:20467 |
| Relógio W1 a W6 | 698:20204 a 698:20261 | | |

Passa sempre os ecrãs para os componentes que já existem e para os tokens. Não copies o código Tailwind do Figma tal como vem.

## Estado (dezembro 2026)

**Feito**
- Backend: os 6 serviços, testes (vitest e pytest), Swagger, gateway, docker-compose, `stack.yml` do Swarm, Postman e CI.
- App:
  - autenticação e recuperar a palavra-passe (código por email; em dev, Mailpit em `http://localhost:8025`);
  - Primeiro acesso: escolher os sistemas que se joga (RF03); são os primeiros ao criar campanhas e personagens;
  - Home (Drafts3), em telemóvel, iPad e PC, com a próxima sessão no topo e entrada por código para quem ainda não tem mesa;
  - Campanhas: criar, editar, regras da casa, convites, código de entrada e personalizar o sistema; atalhos no topo da campanha (ficha, dados, diário, nova nota);
  - Diário da campanha (RF15): resumo das sessões, NPCs e locais; só o mestre escreve e os jogadores só veem o que ele mostra;
  - Sessões: agendar e marcar presença (secção "Próxima sessão" da campanha);
  - Personagens: assistente de criação por sistema e ficha genérica (lançar perícias, atributos, rituais e armas pelo serviço Dados; detalhe, acrescentar e tirar armas e rituais; explicação dos termos, RF20);
  - Dados: mesa 3D e lançar ao abanar o telemóvel;
  - Notas;
  - Offline (RNF06): os dados já vistos ficam no aparelho; os recursos da ficha mudam sem ligação e seguem por uma fila (`src/lib/offline`); os lançamentos sem ligação fazem-se no aparelho e só quem lança os vê (`src/lib/dados/local.ts`);
  - Lembrete da sessão (RF14): notificações locais 1 hora ou 1 dia antes (`src/lib/lembretes.ts`); falta testar em telemóveis reais;
  - Perfil: editar, sistemas, definições, conta (mudar a palavra-passe e eliminar a conta), privacidade, sobre (licenças dos sistemas), tema e alto contraste, avisos e preferências de notificações.

**Prazos de CMU** (confirmar no Moodle)
- Semana de 11/01/2027: relatório final, poster, vídeo e código.
- 14 e 15/01/2027: apresentação com demo funcional, que é eliminatória.
- A defesa de SIC é a 12 e 13/01/2027 e usa este backend: `main` tem de continuar estável.

**Por fazer** (por prioridade; os RF e RNF são os do relatório intermédio de CMU)
1. **Mesa de combate em tempo real** (RF16, essencial; RF17; RNF04, latência < 1 s): encontros, combatentes, ordem de iniciativa, dano e condições. Plano aprovado em `docs/plano-combate.md`. Feito: serviço `realtime` com a API REST e o WebSocket, e a app do mestre e dos jogadores (passos 1 a 4).
2. **Vista TV** (RF19): feita em `/tv` (Expo web), T1 a T4. O T5 pede XP e momentos da sessão, que o modelo não tem.
3. **Login com Google** (RF01): não existe. Precisa das credenciais OAuth da equipa.
4. **Testes:** telemóveis reais (Android e iOS), iPad e PC, e teste SUS com 5 pessoas (RNF08).

O resumo automático do combate (RF18) está feito: ao terminar, o mestre revê um rascunho e junta-o ao diário (`src/lib/resumoCombate.ts`).

Se faltar tempo, passa a trabalho futuro: relógio.

**Calendário proposto**
- Até 04/01: ponto 1.
- Até 07/01: ponto 2.
- Até 10/01: testes, relatório, poster e vídeo.

**Divisão do trabalho** (proposta; falta decidir quem fica com B e C)

| Parte | Quem | Tarefas |
|---|---|---|
| A | Dinis | Mesa de combate em tempo real |
| B | Diana ou Emanuel | Modo offline e lembretes da sessão |
| C | Diana ou Emanuel | Poster e vídeo; vista TV quando o tempo real estiver pronto |

## Relatórios (fora do repositório)

- O relatório intermédio de CMU ainda fala em **Supabase**. No relatório final, isso passa a "backend próprio em microserviços, partilhado com SIC". Muda a Figura 5, a tabela de tecnologias, os RNF01 a RNF03 (JWT em vez de Supabase Auth, permissões na API em vez de RLS) e o modelo de dados (uma BD por serviço).
- No relatório de SIC, o link do repositório é `https://github.com/DinisMiranda/alethea`.
