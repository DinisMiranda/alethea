# Plano: alinhar a app com o Figma "Drafts3" e torná-la responsiva (iPad e PC)

> **Estado (13 dez. 2026):** Fases 1, 2, 3 e 4 feitas (Fase 3 ainda sem revisão). A seguir: Fase 5.
> - Fase 1 (3d3f1f5..0dadc3e) e Fase 4 (2ab9dab..ad0b0f0): feitas e revistas.
> - Fase 2 (3da6d13, 5973a30, correções em eaf4cf5): componentes partilhados, revistos.
>   Por fazer da revisão: escurecimento do Sheet de baixo com fade (não slide); `Interruptor` decorativo para usar dentro de uma ListRow (Fase 6).
> - Fase 3 (ff8684c): NavBar com Início ao centro (toque longo = Menu dos Dados), barra lateral com item Dados em medio/largo, `MenuDados`, `lib/mesa.ts`, `lib/arco.ts`. Falta a revisão.
> - Na web, a API usa o host da página quando `EXPO_PUBLIC_API_URL` é local/privado (`lib/api.ts`). No telemóvel, atualizar o IP do Mac em `apps/mobile/.env` quando mudar.
> - Verificar antes de cada commit: `npm run typecheck && npm run lint && npm test` (na raiz).
> Próxima: Fase 2. As perguntas do fim já foram respondidas: rail com item "Dados" (sim), assistente com os dados
> completos do livro base de Ordem Paranormal (texto escrito por nós, não copiado do livro), preferências de P4 guardadas
> com nota no ecrã. A auditoria ecrã a ecrã está em `docs/auditoria-draft3.md`.


Base: auditoria do designer ao Figma (página Drafts3!!!, 851:2791). Decisões 1 a 9 do pedido tomadas como fechadas.
Repo: `/Users/dinismiranda/Reaper/Projects/uni_work/Ano3/alethea`. Todos os caminhos abaixo são relativos a esta raiz.

**Objetivo:** pôr a app mobile igual ao Drafts3 (navbar, Home D, Ficha, assistente de Ordem Paranormal, Perfil e Definições), com o backend mínimo que isso exige, e a funcionar em telemóvel, iPad e browser (Expo web).

---

## O que encontrei no código (e muda o plano)

1. **O serviço Dados não tem CORS.** `services/dice/app/main.py` não tem `CORSMiddleware`; os serviços Node têm `app.use(cors())` e o Nginx não acrescenta cabeçalhos. Na web, todos os lançamentos falham. Tem de entrar na Fase 1.
2. **Na web, a sessão vive só em memória** (`apps/mobile/src/lib/auth.ts`, `storage` devolve `null` com `Platform.OS === 'web'`): ao atualizar a página, a pessoa sai da conta.
3. **`app.json`:** `"orientation": "portrait"` e `"ios.supportsTablet": false`. `react-native-web` 0.21 e `react-dom` já estão instalados; `web.output` é `"single"` (SPA, serve para uma app com login).
4. **`expo-router/js-tabs` aceita `tabBarPosition: 'left'`** (confirmado em `node_modules/expo-router/build/react-navigation/bottom-tabs/types.d.ts:204`). O rail lateral faz-se com a mesma `NavBar` e sem mudar de navegador.
5. **A app mobile não tem testes** (`apps/mobile/package.json` não tem `test`). Há lógica nova (breakpoints, regras de Ordem Paranormal, escolha da nota da Home) que tem de ter teste primeiro.
6. **Auth:** existem `PATCH /users/me` (só `displayName` e `preferences`) e `DELETE /users/me`. **Não existe** mudar a palavra-passe, nem mudar o email ou o username, nem 2FA, nem sessões por dispositivo. O `update` faz `preferences || $3::jsonb`, uma junção **rasa**: um subobjeto (`notificacoes`, `acessibilidade`) é substituído inteiro.
7. **Characters:** o `POST /characters` **não aceita `skills`** (só se acrescentam uma a uma em `POST /characters/:id/skills`). O assistente cria cerca de 28 perícias de uma vez, por isso o create tem de as aceitar. O Dados lê `skill(nome) { bonus }` por GraphQL (`services/dice/app/services/dice_service.py:11`).
8. **Personagem de campanha:** os membros da campanha veem a ficha (`characterService.get`). A `historia` é "privada" no Figma, por isso tem de ser escondida a quem não é dono (REST e GraphQL).
9. **Campaigns:** a tabela `notes` não tem `session_id`; `sessions` tem `campaign_id`, `title` e `scheduled_at`. "Sessão 12" é o número de ordem da sessão na campanha (calcula-se, não se guarda).
10. **O tema não é aplicado no arranque.** `AletheaThemeProvider` começa sempre em `escuro`; `preferences.tema` só muda quando se toca na linha do Sheet. O `Text` não aplica `tamanhoTexto`.
11. **A app grava o sistema com o nome** (`'Ordem Paranormal'`, em `personagens/nova.tsx`) e o modelo tem `default: 'ordem-paranormal'`. O assistente tem de reconhecer os dois.

---

## Decisões (as minhas, dentro das que já tomaste)

| Decisão | Alternativa rejeitada e porquê |
|---|---|
| Breakpoints e larguras máximas como **constantes da app** em `apps/mobile/src/lib/layout.ts` (`BREAKPOINTS = { medio: 600, largo: 1024 }`, `LARGURA = { texto: 560, lista: 1040 }`) | Pô-los em `@alethea/tokens`: a decisão 9 só deixa entrar dois tokens novos. Se quiseres, passam para `layout.ts` dos tokens noutra altura. |
| Hook `useLayout()` = `useWindowDimensions()` + `classeDe(width)` (função pura, com teste) → `{ classe: 'compacto' \| 'medio' \| 'largo', colunas(n), rail }` | `Dimensions.get` estático: não reage ao Split View do iPad nem ao redimensionar o browser. |
| Rail com `screenOptions.tabBarPosition = rail ? 'left' : 'bottom'` em `(app)/_layout.tsx` e a `NavBar` em modo vertical | Um `Drawer` ou um layout próprio fora das Tabs: duplica a navegação e parte o `navigateToTab` (corrigido no commit 8d2775a). |
| **No rail há um item "Dados" separado do "Início"**, que abre o Menu dos Dados com um clique. O toque longo no botão central continua a funcionar | Só o toque longo: com rato, "carregar sem largar" é difícil de descobrir. **Confirma** (pergunta 1). |
| O ecrã `(app)/dados.tsx` fica como rota das Tabs mas **sai da barra** (a `NavBar` ignora-o); o `MenuDados` tem a ligação "Mais opções (expressão, d10, d100, histórico)" → `router.navigate('/dados')` | Mudá-lo para `perfil/` ou para uma rota modal: perdia-se o URL `/dados` na web e mudavam os imports. |
| Sessão na web em **`localStorage`**, atrás de `apps/mobile/src/lib/storage.ts` (`Platform.OS === 'web'` → `localStorage`, senão `SecureStore`), usado pela sessão, pela marca do onboarding e pelo tema local | `sessionStorage`: perde-se ao fechar o separador. Cookie httpOnly: obriga a mudar o Auth e o gateway. O risco de XSS do `localStorage` vai ao `security`. |
| iPad: `orientation: "default"` + `ios.supportsTablet: true` e **bloquear o retrato nos telemóveis** em runtime com `expo-screen-orientation` (`lockAsync(PORTRAIT_UP)` quando `Device`/largura < 600 no arranque) | Deixar o telemóvel rodar: a Ficha e a Home não estão desenhadas em paisagem. Retrato também no iPad: com `supportsTablet`, o iPad exige todas as orientações para o Split View. |
| `skill.bonus` passa a ser **o total** calculado no serviço (`bonus = treino + outro` quando vêm `treino`/`outro`); `treinada = treino > 0`. O Dados e o GraphQL **não mudam** | Mudar o Dados para somar `treino + outro`: toca no Python e no contrato GraphQL por nada. |
| `descricao` e `historia` como campos de topo do modelo Mongo (como na decisão 5); `historia` removida da resposta para quem não é dono e **não exposta** no GraphQL | Pô-las em `extra`: o `extra` não se filtra por campo e a `historia` vazaria para os membros da campanha. |
| P2 "Bio" e "Na mesa sou" em `preferences.bio` (≤ 280) e `preferences.papelMesa` (`jogador`/`mestre`/`ambos`): **só muda o zod**, sem migração. Username só de leitura, "Mudar foto" desativado | Coluna `bio` nova em `users`: migração e modelo novos para um texto. Editar o username: os membros das campanhas guardam `username` (desnormalizado). |
| `preferences.tema` aceita `automatico` (segue `useColorScheme()`); o alto contraste fica **desativado com "Em breve"** | Um terceiro tema de cores: precisava de tokens novos (proibido pela decisão 9). |
| P4: as preferências **guardam-se** em `preferences.notificacoes`; "Sessões" e "Convites" ficam ativos, "Na mesa" e "Extensões" desativados com "Em breve". **O serviço de notificações ainda não as lê** | Fazer o notifications respeitar as preferências: chamada síncrona ao Auth por cada evento, fora do âmbito do Drafts3. Ver pergunta 3. |
| Nota ↔ sessão: `notes.session_id UUID NULL REFERENCES sessions(id) ON DELETE SET NULL`; o serviço exige que a sessão seja da mesma campanha da nota; a listagem devolve `sessionId`, `sessionTitle` e `sessionNumber` (`ROW_NUMBER` por `scheduled_at`) | Guardar o número: fica errado quando se apaga ou reagenda uma sessão. |
| Home D: a "nota da última sessão" é **a nota mais recente com `sessionId`**; sem nenhuma, o bloco não aparece | A nota mais recente sem mais nada: contradiz "da última sessão". |
| Assistente com **uma rota por passo** (`personagens/assistente/{atributos,origens,classes,pericias,finalizacao}.tsx`) e o rascunho num store zustand (`lib/ordem/rascunho.ts`) | Uma rota com o passo em estado: o "voltar" do browser e do Android saíam do assistente. |
| Regras e catálogo de Ordem Paranormal **na app** (`lib/ordem/catalogo.ts` e `lib/ordem/regras.ts`, puras e testadas); o backend só guarda | Um endpoint de catálogo no characters: mais um contrato para uma lista estática de um só sistema. |
| Testes da app com **vitest** (o mesmo dos serviços), só para `src/lib/**/*.test.ts` (TS puro, sem React Native) | jest-expo com testes de componentes: muito mais configuração. Fica para depois, se quiserem. |
| Ficha: o toque longo no botão central, **com a Ficha aberta**, abre o Menu dos Dados com uma linha extra "Testar perícia…" (a Ficha regista o contexto num store `lib/mesa.ts`). Tocar numa linha da tabela continua a lançar | Um gesto próprio só na Ficha: dois sítios para o mesmo gesto. É o que o onboarding promete ("Segura o botão do dado na Ficha…"). |

---

## Fases

Ordem: fundações → componentes → navegação → backend → ecrãs existentes → ecrãs novos. Cada fase acaba com `npm run typecheck && npm run lint && npm test` verde (e `cd services/dice && pytest -q` quando se mexe no Python) e um commit. As fases 4a a 4c podem correr em paralelo com as 2 e 3.

**Como ver no iPad e na web (vale para todas as fases com UI)**
- Web: `npm --workspace apps/mobile run web` (com `npm run dev:backend` a correr) e, nas ferramentas do Chrome, larguras de **390, 768, 1024 e 1440**. Testar redimensionar a janela com a app aberta.
- iPad: `cd apps/mobile && npx expo start --ios`, escolher um simulador de iPad (Shift+I) no Expo Go, nas duas orientações e no Split View (1/3, 1/2). A orientação e o `supportsTablet` só valem num build de desenvolvimento (`npx expo run:ios` com o simulador de iPad), porque o Expo Go ignora o `app.json` nesse ponto.
- Telemóvel: Expo Go como hoje, para confirmar que o compacto não mudou.

---

### Fase 1 · Fundações responsivas e web (M)

1. **Testes na app.** Acrescentar `vitest` às devDependencies de `apps/mobile/package.json`, o script `"test": "vitest run"` (passa a correr no `npm test` da raiz e no CI) e `apps/mobile/vitest.config.ts` (environment `node`, alias `@` → `src`, `include: ['src/**/*.test.ts']`).
2. **`apps/mobile/src/lib/layout.ts`:** `BREAKPOINTS`, `LARGURA`, `classeDe(width)`, `colunasPara(classe, { compacto, medio, largo })` e o hook `useLayout()`.
   Teste primeiro, `src/lib/layout.test.ts`: 599 → compacto, 600 → medio, 1023 → medio, 1024 → largo; colunas por classe.
3. **`components/ui/Screen.tsx`:** nova prop `largura?: 'texto' | 'lista' | 'total'` (omissão `'lista'`). Em médio/largo, o conteúdo fica com `maxWidth: LARGURA[...]`, `width: '100%'`, `alignSelf: 'center'`. Em compacto não muda nada (continua com `spacing.margemLateral`).
4. **`components/ui/Sheet.tsx`:** o cartão com `maxWidth: LARGURA.texto` e `alignSelf: 'center'` em médio/largo (prepara a `posicao="fundo"` da Fase 2).
5. **`apps/mobile/src/lib/storage.ts`:** `get/set/remove(chave)`, com `localStorage` na web e `SecureStore` no nativo. `lib/auth.ts` passa a usá-lo (a sessão sobrevive a um refresh na web).
6. **`app.json`:** `"orientation": "default"`, `"ios": { "supportsTablet": true, ... }`. Instalar `npx expo install expo-screen-orientation` e bloquear o retrato nos telemóveis em `src/app/_layout.tsx` (só nativo, quando o lado menor do ecrã é < 600).
7. **CORS no Dados:** `services/dice/app/main.py` com `CORSMiddleware` (origens a partir de uma variável `CORS_ORIGINS` em `app/config.py`, `*` em dev, como os serviços Node). Teste em `services/dice/tests/test_cors.py`: um `OPTIONS /api/dice/rolls` com `Origin` devolve `access-control-allow-origin`. Acrescentar a variável a `infra/.env.example`, `infra/docker-compose.yml` e `infra/stack.yml`.
8. Rever `src/app/(app)/personagens/index.tsx`: o `Math.min(width, 402)` passa a usar `useLayout()` (usa-se já na Fase 5).

- **Verificar:** typecheck, lint, `npm test` (vitest da app incluído), `pytest -q`. Na web: login, F5 e a sessão mantém-se; lançar um dado sem erro de CORS na consola. No iPad: rodar sem cortes, conteúdo centrado.
- **Riscos:** `localStorage` exposto a XSS (vai ao `security`). O bloqueio de orientação precisa de um build nativo; no Expo Go não se vê. O `vitest` tem de ignorar os ficheiros `.tsx` (o eslint do Expo pode queixar-se do `vitest.config.ts`; acrescentar ao `eslint.config.js` se for preciso).
- **Commits:** `chore(mobile): vitest para a lógica da app`, `feat(mobile): breakpoints, coluna centrada e sessão guardada na web`, `fix(dice): CORS para a app web`.

### Fase 2 · Tokens e componentes partilhados (M)

1. **Tokens** (`packages/tokens/src/colors.ts`, `typography.ts`): `fixa.escurecimentoForte: '#191514D9'` (no tipo `fixa` e no objeto) e `navegacao.fontSize` de 11 para **12**. Atualizar `packages/tokens/README.md`.
2. **`ui/Header.tsx`:** props `align?: 'inicio' | 'centro'` e `back?: boolean` (o voltar passa a ser **sempre redondo**: o `IconButton` de 44 com `ChevronLeft`). Com `align="centro"`, espaçador de 44 à direita quando não há `right`. Isto cumpre "um único estilo de voltar".
3. **Componentes novos em `components/ui/`** (exportados em `index.ts`):
   - `Interruptor.tsx`: linha tocável, `accessibilityRole="switch"`, `accessibilityState.checked`, cores de `superficie.marca`/`superficie.campo`/`superficie.fundo`/`texto.secundario`, animação de 150 ms (`duration.rapida`) desligada com "reduzir movimento".
   - `Radio.tsx`: sai de `campanhas/criar.tsx`.
   - `BarraProgresso.tsx`: 6 de altura; substitui a barra à mão de `perfil/index.tsx` e de `BarraRecurso`.
   - `Grelha.tsx`: `FlatList` com `numColumns = useLayout().colunas(...)` e `key={colunas}` (uma `FlatList` não pode mudar `numColumns` sem remontar).
4. **Variantes:**
   - `Segmented variant="contido"`;
   - `Button variant="suave"` (fundo `superficie.campo`, texto `texto.marca`);
   - `Sheet posicao="fundo"` (pega de 59×4, ícone num círculo de 65; em largo fica centrado como o modal);
   - `ListRow titleTone?: 'principal' | 'marca' | 'perigo'` e `disabled` + `badge="Em breve"` (para as linhas sem backend);
   - `TextField labelStyle="rotulo"`.
5. **Componentes da app:**
   - `components/NotaCard.tsx` sai de `notas/index.tsx`, com o rodapé opcional "Sessão N ›";
   - `components/CampanhaArco.tsx` (arco largo 289×165, capa, nome em `corpo/l`, ornamento);
   - `components/Carrossel.tsx` (FlatList horizontal com `snapToInterval` e os vizinhos a espreitar; em largo mostra 2 ou 3 cartões inteiros);
   - `components/Pager.tsx` (FlatList horizontal com `pagingEnabled` e indicador dourado; na web, setas ‹ › porque não há swipe com o rato).
- **Testes:** os componentes não têm teste automático (não há renderer). As funções puras que saírem daqui (ex.: `percentagem(atual, max)` da barra, `numeroSessaoTexto`) têm teste em `src/lib`.
- **Verificar:** typecheck e lint. Ecrã temporário só em dev **ou** verificar ao vivo nos ecrãs existentes que já usam `Header`, `Sheet` e `Segmented` (C1, criar campanha, P1). Na web: foco com o Tab do teclado visível nos `Interruptor` e `Radio`.
- **Riscos:** mudar o `back` do `Header` mexe em todos os ecrãs secundários de uma vez (é intencional, decisão 7); rever C2 a C4, N5/N6 e a Ficha. Mudar `navegacao` para 12 pode cortar "Personagens" em telemóveis estreitos: testar a 360.
- **Commits:** `feat(tokens): escurecimento forte e navegação a 12`, `feat(mobile): componentes partilhados do Drafts3`.

### Fase 3 · NavBar, rail e Menu dos Dados (M)

1. **`components/NavBar.tsx`:**
   - ordem `campanhas, personagens, [início], notas, perfil`;
   - o botão central faz `navigateToTab` para `index` com `onPress` e abre o menu com `onLongPress` (`delayLongPress` de 350);
   - `accessibilityActions=[{name:'activate', label:'Início'}, {name:'longpress', label:'Abrir dados'}]` e `accessibilityHint`;
   - itens com 72 de largura, `justifyContent: 'center'` e `gap` de 5;
   - rótulos `navegacao` (12); mantém o anel do item ativo.
   - **Modo rail** (quando `useLayout().rail`): coluna vertical à esquerda, com largura fixa de cerca de 96, o logótipo em cima, o botão Início, um item **"Dados"** e os quatro destinos, e `paddingTop` com `insets.top`.
2. **`(app)/_layout.tsx`:** `screenOptions.tabBarPosition` conforme `rail`; a tab `dados` mantém-se, mas não aparece na barra.
3. **`components/MenuDados.tsx`:**
   - `Modal` transparente com fundo `fixa.escurecimentoForte`, "Escolhe o dado" em `display/m` e "Toca num dado para rolar · toca fora para fechar";
   - cinco dados em arco à volta do botão (d4, d6, **d20**, d8, d12; reaproveita `DadoBotao`, que sai de `dados.tsx` para `components/DadoBotao.tsx`), com halo;
   - entrada em leque de 250 ms (`duration.base`), sem animação com "reduzir movimento";
   - o resultado vai para o `ResultadoDado`;
   - ligação "Mais opções" → `/dados`;
   - em médio/largo o arco fica centrado no ecrã, não ancorado ao botão.
   - O estado aberto/fechado vive num store zustand `lib/mesa.ts` (`menuDadosAberto`, `contextoTeste`), para a NavBar e a Ficha o partilharem.
- **Testes:** `lib/mesa.test.ts` (abrir/fechar, registar e limpar o contexto). Ver o arco com uma função pura `posicoesArco(n, raio)` com teste.
- **Verificar:** telemóvel (toque = Início, toque longo = menu, VoiceOver lê as duas ações); web largo (rail à esquerda, o item Dados abre o menu, Esc fecha o modal); iPad a rodar (passa de barra a rail sem perder a tab).
- **Riscos:** o Home deixa de ser acessível pelo antigo "Dados"; quem tem o hábito perde o atalho (é a decisão). O `Modal` na web (RNW 0.21) não prende o foco; acrescentar `onKeyDown` Esc só na web. O `tabBarPosition: 'left'` pode não respeitar `insets.left` em paisagem com notch: testar no simulador de iPhone em paisagem (está bloqueado, mas o iPad mini é largo).
- **Commit:** `feat(mobile): navbar com início ao centro, rail e menu dos dados`.

### Fase 4 · Backend (M)

Teste primeiro em cada serviço; openapi, Postman e testes em todos.

**4a · auth** (`services/auth`):
- `src/controllers/authController.js`, `updateSchema.preferences` acrescenta:
  - `tema: enum(['claro','escuro','automatico'])`;
  - `bio: string().trim().max(280)`;
  - `papelMesa: enum(['jogador','mestre','ambos'])`;
  - `notificacoes: object({ lembrete: enum(['1h','1d']), lembreteAtivo: boolean, convites: boolean }).partial()`;
  - `acessibilidade: object({ reduzirAnimacoes, negrito, vibrarDados: boolean }).partial()`.
- Nada no modelo (JSONB).
- Testes em `test/authService.test.js` (ou `test/preferences.test.js` só com o schema): aceita `automatico`, recusa `bio` com 281 caracteres, recusa chaves desconhecidas? (o zod deixa-as cair por omissão; confirmar que **não** passam para a BD).
- `src/docs/openapi.js`: o esquema `Preferences`.
- Postman: um pedido "Preferências de notificação" na pasta Utilizadores.

**4b · characters** (`services/characters`):
- `models/characterModel.js`: `skill` + `treino: Number (default 0)` e `outro: Number (default 0)`; personagem + `descricao: String (max 500)` e `historia: String (max 5000)`.
- `controllers/characterController.js`:
  - `items.skills` aceita `treino` e `outro` (int, 0 a 99 e −99 a 99);
  - `body` aceita `descricao`, `historia` e `skills: z.array(items.skills).max(60).optional()`.
- `services/characterService.js`:
  - função `normalizarPericia(s)` → `bonus = (treino ?? 0) + (outro ?? 0)` quando vem `treino` ou `outro`, e `treinada = treino > 0`; aplicada no `create` e no `addItem`;
  - em `get` e `list(campaignId)`, para quem não é dono, devolver sem `historia` (função `vistaPublica(c, userId)`).
- `graphql/schema.js`: `Skill { treino: Int!, outro: Int! }`, `Character { descricao: String }` (sem `historia`).
- Testes primeiro em `test/characterService.test.js`:
  - `treino 5 + outro 2` → `bonus 7` e `treinada true`;
  - o create com `skills` guarda-as;
  - um membro da campanha não recebe `historia`, o dono recebe.
- Teste em `test/graphql.test.js`: `skill { treino outro bonus }`.
- Openapi: `Skill` e `CharacterInput`.
- Postman: "Criar personagem com perícias (Ordem Paranormal)" e uma verificação na pasta Permissões (o segundo utilizador não vê `historia`).

**4c · campaigns** (`services/campaigns`):
- `src/db.js`: `ALTER TABLE notes ADD COLUMN IF NOT EXISTS session_id UUID REFERENCES sessions(id) ON DELETE SET NULL` e um índice.
- `models/noteModel.js`:
  - `N` com `n.session_id AS "sessionId"`, `s.title AS "sessionTitle"` e o número (`(SELECT count(*) FROM sessions s2 WHERE s2.campaign_id = s.campaign_id AND s2.scheduled_at <= s.scheduled_at) AS "sessionNumber"`), com `LEFT JOIN sessions s`;
  - o `create` e o `update` aceitam `sessionId` (no `update`, `null` explícito desliga a sessão; atenção ao `COALESCE`, que não deixa pôr `null`).
- `controllers/campaignController.js`: `noteBody` + `sessionId: id.nullable().optional()`; o `updateNote` deixa passar `sessionId`.
- `services/campaignService.js`: `assertSessaoDaCampanha(sessionId, campaignId)`:
  - `sessionId` sem `campaignId` → 400;
  - sessão de outra campanha → 400;
  - sessão inexistente → 404.
- Testes primeiro em `test/campaignService.test.js`, com o fake `notes` e `sessions`: os quatro casos acima e o `update` que desliga.
- Openapi: `Note` e `NoteInput`. Postman: "Nota ligada a uma sessão".
- `infra/scripts/seed-demo.mjs`: dar `sessionId` a uma nota de demonstração (a Home D precisa).

- **Verificar:** `npm test` (os três serviços), `npm run dev:backend`, a coleção no Runner, Swagger de auth, characters e campaigns. Confirmar que `POST /api/dice/rolls` com `characterId` + `skill` continua a somar o bónus certo (o Dados não muda).
- **Riscos:**
  - Fichas antigas sem `treino`/`outro`: o default 0 no Mongoose não reescreve `bonus` (fica o valor antigo). A app mostra Treino 0 e Outro 0 com um Bónus diferente da soma; aceitável, ou mostrar "Outro = bonus − treino" só na leitura.
  - Preferências rasas: a app tem de mandar sempre o subobjeto `notificacoes` inteiro; teste no 4a.
  - A migração `ALTER TABLE` corre no arranque de cada réplica: é idempotente (`IF NOT EXISTS`).
- **Commits:** `feat(auth): preferências de tema automático, bio, notificações e acessibilidade`, `feat(characters): treino e outro nas perícias, descrição e história privada`, `feat(campaigns): notas ligadas a sessões`, `feat(postman): pedidos do Drafts3`.

### Fase 5 · Ecrãs existentes: Home, Notas e acertos (M)

1. **`lib/types.ts`:**
   - `Campaign.coverUrl?`;
   - `Note.sessionId?`, `sessionTitle?`, `sessionNumber?`;
   - `Skill.treino`, `Skill.outro`;
   - `Character.descricao?`, `historia?`;
   - `Preferences`, com os campos novos da Fase 4a.
2. **`lib/queries.ts`:** `useSessions(campaignId)` (`GET /campaigns/:id/sessions`).
3. **`lib/home.ts`:** `notaDaUltimaSessao(notas)`, pura. Teste `home.test.ts`: escolhe a mais recente com `sessionId`; devolve `null` quando nenhuma tem sessão.
4. **`(app)/index.tsx`, Home D:**
   - divisor + logótipo;
   - **sino** (`IconButton Bell`, com ponto se houver avisos por ler) → `/perfil/avisos`;
   - "Campanhas" com `Carrossel` + `CampanhaArco`;
   - `NotaCard` largo, só se houver nota;
   - "Personagens" com arcos de 110, "Nova personagem" e "Ver todos".
   - Usa `useCampaigns`/`useCharacters` (hoje tem queries próprias com chaves `['characters','mine']`, que não são invalidadas pelas mutações: corrigir).
   - Estados vazios dos três blocos.
   - Em largo: duas colunas (Campanhas à esquerda; Nota e Personagens à direita).
5. **Notas:**
   - `notas/index.tsx`: `Screen divisor={false}` + `Header` + `<Divisor/>`; botão filtrar à direita da pesquisa; "+ Nova nota" no fim da lista; chips sem "Pessoais" e com `hitSlop`; `Grelha` com 1, 2 ou 3 colunas.
   - `components/NotaForm.tsx`: voltar redondo; rótulo da campanha também em editar (só leitura); escolher a **sessão** (chips de `useSessions`) quando há campanha; "Guardar alterações" e "Apagar nota" mantidos.
6. **Acertos pequenos:**
   - `(auth)/recuperar.tsx`: textos e link dourado;
   - `EntrarComCodigo.tsx`: `labelStyle="rotulo"` e placeholder "Ex.: D7V-42Q";
   - `campanhas/criar.tsx`: secções "Os teus sistemas" e "Outros" a partir de `preferences.sistemas`, e `Radio` de `ui`;
   - `campanhas/[id].tsx` (C4): link de convite só de leitura + "Copiar código" (`npx expo install expo-clipboard`). O link usa o esquema `alethea://`, já que não há domínio; "Aprovar quem entra" e "x de y" ficam de fora;
   - `campanhas/index.tsx` e `personagens/index.tsx`: `Grelha` (campanhas 1, 2 ou 3 colunas; personagens 2, 3 ou 4 arcos) e título centrado em Personagens.
- **Verificar:** Home com o seed de demonstração (`npm run seed:demo`) e com uma conta vazia; web a 390, 768 e 1440; iPad em paisagem (a Home em duas colunas).
- **Riscos:** `Carrossel` com snap na web (o scroll horizontal com o rato não faz snap; as setas do `Pager`/`Carrossel` resolvem). `expo-clipboard` na web usa `navigator.clipboard` (precisa de HTTPS ou localhost).
- **Commits:** `feat(mobile): home D com campanhas em arco largo e última nota`, `feat(mobile): notas ligadas a sessões e acertos do Drafts3`.

### Fase 6 · Perfil e definições que já existem (M/L)

Pasta `src/app/(app)/perfil/`:

| Rota | Ecrã | O que faz |
|---|---|---|
| `index.tsx` | P1 | Sem Sheets nem "Terminar sessão". Linhas para `editar`, `sistemas`, `avisos` ("Avisos · N por ler"), `notificacoes`, `definicoes`. "Ligar extensão" desativada, "Em breve" |
| `editar.tsx` | P2 | Nome, username só de leitura, bio, "Na mesa sou" (`Segmented` contido); "Mudar foto" desativado |
| `sistemas.tsx` | P3 | Interruptor por sistema de `SISTEMAS`; "+ Adicionar outro sistema" abre um Sheet com campo de texto |
| `avisos.tsx` | — | **O conteúdo atual de `notificacoes.tsx`** (a lista, ler e ler todas). É o destino do sino da Home |
| `notificacoes.tsx` | P4 | Preferências |
| `definicoes.tsx` | P8 | Conta e palavra-passe, Privacidade, Idioma, Tema e acessibilidade, Sobre a app ("Em breve" ou uma versão a partir de `expo-constants`), Terminar sessão (`titleTone="perigo"`) → `Sheet posicao="fundo"` com "Terminar sessão" (`perigo`) e "Cancelar" (`suave`) |
| `tema.tsx` | P12 | Claro / Escuro / Automático, slider do tamanho do texto, reduzir animações, negrito, vibrar ao rolar (os três últimos guardados); alto contraste desativado |

- **Preferências aplicadas na app:**
  - `theme/index.tsx` ganha `escalaTexto`, `negrito` e `reduzirAnimacoes` e o modo `automatico` (`useColorScheme()`);
  - `components/PreferenciasSync.tsx` (montado em `(app)/_layout.tsx`) aplica `useProfile().data.preferences` quando o perfil chega; o tema também vai para o `storage` local, para não piscar no arranque;
  - `ui/Text.tsx` multiplica `fontSize` (e `lineHeight`) pela escala;
  - `Slider` próprio em `ui/Slider.tsx`, com 4 paragens (1, 1,1, 1,2, 1,3), gesture-handler e alternativa por teclado e leitor de ecrã (`accessibilityActions increment/decrement`).
  - "Vibrar ao rolar" precisa de `expo-haptics`; sem ele, fica desativado.
- **Testes:** `lib/preferencias.test.ts` com `temaEfetivo(pref, esquemaSistema)`, `escalaValida(n)` e `juntarNotificacoes(atual, mudanca)` (manda sempre o subobjeto inteiro).
- **Verificar:** mudar o tema e o tamanho do texto, sair e voltar a entrar (persiste); `tamanhoTexto` 1,3 no telemóvel de 360 (nada cortado na NavBar nem na Ficha); "Terminar sessão" pede confirmação; o sino da Home abre os avisos.
- **Riscos:** a escala de texto parte layouts de altura fixa (NavBar, `Hexagono`, tabela da Ficha); limitar a escala nesses componentes (`allowFontScaling`/escala máxima). Mudar `perfil/notificacoes` de significado parte as ligações antigas: procurar `'/perfil/notificacoes'` (hoje só em `perfil/index.tsx`).
- **Commits:** `feat(mobile): perfil e definições em ecrãs próprios`, `feat(mobile): tema automático, tamanho do texto e acessibilidade`.

### Fase 7 · Ficha redesenhada (L)

- **`personagens/[id].tsx`** reescrita com três zonas, sem scroll:
  1. cabeçalho (arco de 78, nome, PV a toda a largura, PE e SAN lado a lado, com `BarraProgresso`); um `IconButton` "⋯" à direita abre um Sheet com "Editar recursos", "+ Perícia" e "Apagar personagem" (perigo, com confirmação);
  2. `Pager` com Perícias, Rituais e Armas; tocar num item mostra o detalhe **dentro do painel**, com o voltar redondo;
  3. rodapé com `CartaoAtributos` (hexágonos 3+2) e um cartão do ritual em destaque.
- **Componentes novos em `components/ficha/`:** `TabelaPericias.tsx` (FlatList, colunas Perícia · Dado · Bónus · Treino · Outro, marcadores * e +), `ListaRituais.tsx`, `DetalheRitual.tsx`, `ListaArmas.tsx`, `DetalheArma.tsx` (os campos que existem: dano, crítico, alcance, tipo), `CartaoAtributos.tsx`.
  - `components/Ficha.tsx` fica com `BarraRecurso` (que passa a usar `BarraProgresso`), `Cartao` e `fmtBonus`.
- **Largo** (iPad em paisagem e PC): duas colunas. À esquerda, o cabeçalho, os atributos e o ritual em destaque; à direita, o painel com a altura toda. Em médio, a coluna única com o painel mais alto.
- **Teste de perícia:** a Ficha regista `contextoTeste` em `lib/mesa.ts` (`useFocusEffect`) e o `MenuDados` mostra "Testar perícia…" com a lista das perícias, que lança `{ characterId, attribute, skill }`.
- **Testes:** `lib/ficha.test.ts` com `marcadoresPericia(skill)`, `colunasPericia(skill, atributos)` (Treino e Outro a partir de fichas antigas) e `resumoRitual(r)`.
- **Verificar:** a ficha do seed num telemóvel de 667 de altura (iPhone SE: o painel não pode empurrar o rodapé para fora; se não couber, o painel encolhe e só a tabela faz scroll); toque longo na Ficha → "Testar perícia"; iPad em paisagem em duas colunas; web com as setas do `Pager`.
- **Riscos:** "sem scroll" em ecrãs baixos (SE) e com a escala de texto a 1,3; ter um mínimo de altura para o painel e scroll interno. A FlatList dentro do `Pager` horizontal tem conflitos de gestos no Android: testar num Android.
- **Commit:** `feat(mobile): ficha com painel de perícias, rituais e armas`.

### Fase 8 · Ecrãs novos: onboarding, P9, P10 e P11 (M)

1. **Onboarding:** `src/app/onboarding.tsx` (no Stack da raiz, fora de `(auth)` e de `(app)`). Três páginas com `Pager`, "‹ ›" redondos, "Avançar introdução ›" e o arco grande com estrela (`ArcCard` grande ou `components/MolduraArco.tsx`).
   - `src/app/index.tsx` (Splash) redireciona para `/onboarding` se `storage.get('alethea.onboarding') !== '1'`; no fim, ou ao saltar, grava `'1'`.
   - Ilustração da página 1: exportada do Figma pelo designer (só leitura) para `assets/images/onboarding-1.png`.
2. **P9 `perfil/conta.tsx`:**
   - email e username só de leitura;
   - "Alterar palavra-passe", 2FA, "Dispositivos" e "Desativar conta" desativados, com "Em breve";
   - **"Eliminar conta"** (`titleTone="perigo"`): `Sheet posicao="fundo"` com confirmação escrita (escrever o username), depois `DELETE /api/users/me` → `logout()` → `/(auth)`.
3. **P10 `perfil/privacidade.tsx`:** só UI, tudo desativado com "Em breve"; a "Política de privacidade" abre um texto estático ou fica desativada.
4. **P11 `perfil/idioma.tsx`:** `Radio` com Português (Portugal) e English (os valores que o Auth aceita); Español e Français desativados. Grava `preferences.idioma` e diz numa nota que **a tradução da app ainda não existe** (o i18n fica de fora).
- **Testes:** `lib/onboarding.test.ts` (com o `storage` simulado: mostra uma vez). Confirmação de eliminar: `podeEliminar(texto, username)`.
- **Verificar:** desinstalar ou limpar o storage → aparece o onboarding uma vez; na web, `localStorage.clear()`; eliminar uma conta de teste e confirmar no Postman que as campanhas, as fichas e os avisos dela desaparecem (o evento `utilizador.eliminado` já existe).
- **Riscos:** o redirect do onboarding pode chocar com o da sessão (Splash → `/(app)`); a ordem certa é onboarding primeiro, sessão depois.
- **Commit:** `feat(mobile): onboarding, conta, privacidade e idioma`.

### Fase 9 · Assistente de criação para Ordem Paranormal (L)

1. **`lib/ordem/catalogo.ts`:** `ATRIBUTOS` (com descrições), `PERICIAS` (as 28, com atributo e marcadores), `ORIGENS` (nome + 2 perícias treinadas), `CLASSES` (Combatente, Especialista, Ocultista: PV, PE e SAN iniciais, perícias treinadas fixas e quantidade a escolher + INT). Textos em pt-PT (o Figma está em pt-BR).
2. **`lib/ordem/regras.ts`** (testes primeiro, `regras.test.ts`):
   - `pontosRestantes(attrs)`: começa em 1; 4 pontos; máximo 3; baixar um a 0 dá +1; só um a 0;
   - `podeMudar(attrs, chave, delta)`;
   - `periciasTreinadas(origem, classe, escolhidas)`;
   - `periciasPorEscolher(classe, INT, jaTreinadas)`;
   - `recursosIniciais(classe, VIG, PRE)`;
   - `montarPersonagem(rascunho)` → corpo do `POST /characters` (`system: 'Ordem Paranormal'`, `attributes`, `resources`, `skills` com `treino: 5` nas treinadas e `0` nas outras, `origin`, `class`, `descricao`, `historia`).
3. **`lib/ordem/rascunho.ts`:** store zustand com o rascunho e `reset()`.
4. **Rotas em `personagens/assistente/`:** `_layout.tsx` (Stack com cabeçalho "nome do sistema ou da campanha" em gótico centrado, "‹ ›" redondos, indicador de passo) e os cinco ecrãs `atributos.tsx`, `origens.tsx`, `classes.tsx`, `pericias.tsx`, `finalizacao.tsx`. Cada passo valida antes do "›"; se o rascunho estiver vazio (por exemplo, F5 na web a meio), volta ao 1.º passo.
5. **`personagens/nova.tsx`:** o 1.º bloco escolhe o sistema e a campanha. Com `ehOrdemParanormal(sistema)` (`'Ordem Paranormal'` ou `'ordem-paranormal'`, com teste) → `router.push('/personagens/assistente/atributos')`; senão, o formulário genérico de hoje.
6. **Componentes:** `components/assistente/CartaoEscolha.tsx`, `ValorHexagono.tsx` (hexágono com «‹ ›»), `ArcoClasses.tsx`.
- **Largo:** a lista de origens e de perícias em `Grelha` de 2 colunas; o texto de regras ao lado em vez de por baixo.
- **Verificar:** criar uma personagem completa → abre a ficha com as perícias treinadas a +5 e os recursos certos; lançar Percepção a partir da ficha (o Dados soma o `bonus`); voltar atrás no browser a meio do assistente mantém o rascunho; um sistema que não é OP continua no formulário.
- **Riscos:** os números das regras dependem da edição do livro (pergunta 2). Numa criação, 28 perícias em `skills` passam o limite de 60, mas confirmar que o rate limit do gateway (30/s) não pesa, porque é um só pedido.
- **Commit:** `feat(mobile): assistente de criação para Ordem Paranormal`.

---

## Estimativas

| Fase | Tamanho |
|---|---|
| 1 Fundações responsivas e web | M |
| 2 Tokens e componentes | M |
| 3 NavBar, rail e Menu dos Dados | M |
| 4 Backend (auth, characters, campaigns) | M |
| 5 Home, Notas e acertos | M |
| 6 Perfil e definições existentes | M/L |
| 7 Ficha | L |
| 8 Onboarding, P9, P10 e P11 | M |
| 9 Assistente OP | L |

---

## Riscos transversais

- **Web:** RNW não suporta tudo do `Modal` (foco, Esc), o `KeyboardAvoidingView` não faz nada e o `Pressable` com `onLongPress` funciona com o rato, mas ninguém o descobre (daí o item Dados no rail). `expo-secure-store` não existe na web (resolvido com `lib/storage.ts`). `lucide-react-native` e `react-native-svg` funcionam na web.
- **iPad:** o Expo Go não respeita `supportsTablet` nem `orientation`; o teste real precisa de `npx expo run:ios` num simulador de iPad. Com `supportsTablet: true`, a App Store pede capturas de iPad (só interessa se publicarem).
- **Regressões no telemóvel:** o `Header` (voltar redondo), a NavBar (Home ao centro) e a escala de texto mexem em todos os ecrãs. Rever cada ecrã no compacto no fim das Fases 2, 3 e 6.
- **Dados existentes:** fichas sem `treino`/`outro`; notas sem `sessionId` (a Home D esconde o bloco); preferências antigas sem `notificacoes` (defaults na app).
- **CI:** o `npm test` passa a correr o vitest da app. Se o vitest precisar de transformar módulos de React Native por engano (um import de `react-native` num `lib/*.ts`), o CI parte; regra: os ficheiros testados em `lib/` não importam `react-native`.

## Fora de âmbito (de propósito)

- Relógio (WATCH), TV, "Ligar extensão" (EX), passos de emparelhamento.
- Upload de foto (P2 e Finalização), `expo-image-picker`.
- Mudar a palavra-passe, o email ou o username, 2FA, dispositivos, desativar conta, perfis públicos e mensagens (P9 e P10 mostram "Em breve").
- Tradução da app (i18n); P11 só grava a preferência.
- Alto contraste (precisava de tokens novos).
- O serviço de notificações respeitar as preferências de P4; lembrete antes da sessão (não há agendador).
- C4: "Aprovar quem entra", limite "x de y" e link `https://alethea.app`.
- Arma: categoria, propriedades e descrição (o detalhe mostra o que o modelo tem).
- Tempo real na Mesa, Mesa de combate, Sessões na app (só o seletor de sessão nas notas), modo offline.
- Corrigir os erros do Figma (lista na secção 5 da auditoria: fazes tu à mão).

## Perguntas

1. **Rail no PC e no iPad:** aceitas um item "Dados" separado no rail (além do toque longo no Início)? Recomendo que sim. Não bloqueia: sigo com isto se não disseres nada.
2. **Regras de Ordem Paranormal (bloqueia só a Fase 9):** que edição seguem (livro base 1.x) e querem as cerca de 26 origens do livro base ou só um subconjunto? Recomendo o livro base com todas as origens, só nome e duas perícias (sem os poderes de origem).
3. **P4 sem efeito:** está bem que as preferências de notificação fiquem guardadas sem o serviço as aplicar ainda? Recomendo que sim, com uma nota no ecrã. Não bloqueia.

## Precisa de

- **designer:**
  - na Fase 2 (`CampanhaArco`, `Carrossel` e `Pager` na web, com setas) e na Fase 3 (rail para médio e largo, que não existe no Figma, e a posição do Menu dos Dados num ecrã largo);
  - na Fase 7 (Ficha em duas colunas e o caso do iPhone SE);
  - na Fase 8 (exportar a ilustração do onboarding do Figma, só leitura).
  - Protótipos ou capturas antes de implementar o rail e a Ficha larga.
- **security** (em paralelo com o `reviewer`):
  - Fase 1 (token em `localStorage` na web, CORS do Dados com `*`);
  - Fase 4 (a `historia` não pode vazar por REST, GraphQL nem `list?campaignId`; limites dos campos novos; o `sessionId` de outra campanha);
  - Fase 8 (eliminar a conta).
- **reviewer:** no fim de cada fase, antes do commit.
