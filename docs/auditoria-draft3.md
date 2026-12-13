# Auditoria: app mobile vs. Figma "Drafts3!!!" (851:2791)

Auditoria só de leitura (12 dez. 2026). Nada foi alterado no Figma nem no código.
Comparação feita entre as capturas dos frames (pasta `draft3-shots/`) e o código em `apps/mobile/src` e `packages/tokens/src`.
A app não foi posta a correr: a comparação é com o código, não com capturas da app.

Capturas: não estão no repositório. Cada ecrã tem o node id do Figma ao lado, por isso a captura tira-se do ficheiro `3rJRdywuubxbZ90s4ExLSl` (página Drafts3!!!).

---

## 1. Tabela resumo

Estado: **=** praticamente igual · **≈** pequenas diferenças · **≠** muda bastante · **novo** não existe na app.

| Ecrã (node) | Rota / componente na app | Estado | Precisa de novo (ui/tokens) | Esforço |
|---|---|---|---|---|
| LOADING 851:2792 | splash nativo (`app.json`, `expo-splash-screen`) | = | — | S |
| SPLASH 851:2794 | `src/app/index.tsx` | = | — | — |
| ONBOARDING 851:2900, 851:2923, 851:2938 | não existe | novo | `Onboarding` (pager), `MolduraArco` | M |
| AUTH 851:2953 | `(auth)/index.tsx` | = | — | — |
| LOGIN 851:2960 | `(auth)/login.tsx` | = | — | — |
| REG 851:2971 | `(auth)/registo.tsx` | = | — | — |
| A5 Recuperar 851:2983 | `(auth)/recuperar.tsx` | ≈ (textos, link) | — | S |
| HOME ×4 (851:2992, 871:13923, 872:14203, 873:3029) | `(app)/index.tsx` | ≠ | `CampanhaArco` + carrossel, `NotaCard` partilhado | M |
| C1 / C1A / C1B 851:3060, 3154, 3236 | `campanhas/index.tsx` | = | — | — |
| Modal código 851:3621 | `EntrarComCodigo.tsx` + `Sheet` | ≈ | — | S |
| C2 851:3323 | `campanhas/criar.tsx` (passo 1) | ≈ (secções) | `Radio` passa para `ui` | S |
| C3 851:3423 | `campanhas/criar.tsx` (passo 2) | = | — | S |
| C4 851:3520 | `campanhas/[id].tsx?novo=1` | ≈ (link, copiar, aprovar) | — | S/M |
| CharSheet per / ritual / lista / armas / arma (851:3637, 3722, 3831, 3924, 4022) | `personagens/[id].tsx` + `Ficha.tsx` | ≠ (layout novo) | `Pager` com indicador, `TabelaPericias`, `CartaoAtributos`, `DetalheRitual`, `DetalheArma` | L |
| Personagens 851:4126 | `personagens/index.tsx` | ≈ | `Header` centrado | S |
| Atributos / Origens / Classes / Perícias / Finalização (851:5389, 5463, 5545, 5657, 4389) | `personagens/nova.tsx` (formulário único) | ≠ (assistente em 5 passos) | `Stepper` hexagonal, `CartaoEscolha`, `CabecalhoAssistente` | L |
| Menu dos Dados v2 851:5955 | `(app)/dados.tsx` (ecrã inteiro) | ≠ (passa a sobreposição) | `MenuDados` (overlay em arco) | M |
| P1 Perfil 851:4196 | `perfil/index.tsx` | = (só a navegação das linhas muda) | — | S |
| P2 Editar perfil 851:4306 | `Sheet` dentro de `perfil/index.tsx` | ≠ (ecrã próprio, mais campos) | `Segmented` contido | M |
| P3 Sistemas 851:4402 | `Sheet` dentro de `perfil/index.tsx` | ≠ (ecrã próprio, interruptores) | `Interruptor` | S/M |
| P4 Notificações 851:4492 | `perfil/notificacoes.tsx` (lista de avisos) | ≠ (é um ecrã de **preferências**) | `Interruptor`, `Segmented` contido | M |
| EX Ligar extensão 851:4592 | linha "Ligar extensão" sem destino | novo | cartão com borda | S |
| WATCH 851:4683 | não existe | novo | `CodigoDigitos`, `BarraProgresso` | M (UI) / L (real) |
| TV 851:4776 | não existe | novo | `CodigoDigitos`, `Select`, `BarraProgresso` | M (UI) / L (real) |
| P8 Definições 851:2801 | `Sheet` dentro de `perfil/index.tsx` | ≠ (ecrã próprio, 6 linhas) | `ListRow` tom perigo | S |
| P9 Conta 851:4875 | não existe | novo | `Interruptor` | M |
| P10 Privacidade 851:4978 | não existe | novo | `Interruptor` | S (UI) |
| P11 Idioma 851:5084 | não existe | novo | `Radio` | S (UI) / L (i18n real) |
| P12 Tema & acessibilidade 851:5175 | linha "Tema" no `Sheet` | ≠ | `Segmented` contido, `Slider` | M |
| Terminar sessão 851:5278 | botão perigo em P1, sem confirmação | ≠ | `Sheet` no fundo, `Button` "suave" | S |
| N4 Notas 851:5739 | `notas/index.tsx` | ≈ | `NotaCard` com sessão | S |
| N5 / N6 851:5829, 5892 | `NotaForm.tsx` | ≈ | `IconButton` voltar | S |

---

## 2. Componentes partilhados (afetam vários ecrãs)

### 2.1 NavBar (`src/components/NavBar.tsx`) — a mudança mais importante
Instância oficial "NAVBAR · Dark Mode · 402" (captura `draft3-shots/navbar_851-4305.png`).

- **O botão azul do centro passa a ser a HOME, não os Dados.** No Figma a instância chama-se `Home` e o onboarding diz "Segura o botão de Home para acederes aos dados!". Ou seja: toque = Início; toque longo = abre o Menu dos Dados (sobreposição em arco, 851:5955). Hoje: toque = tab `dados`, e a Home (`(app)/index`) não tem botão na barra.
- Na Ficha, o mesmo toque longo abre a escolha da perícia para o teste (onboarding "Testes", 851:2938). Não há ecrã desenhado para essa escolha.
- Rótulos em `mobile2/botao` (Afacad Bold **12**); a app usa `typography.navegacao` (11). Ou se muda a NavBar para `botao`, ou se atualiza o token `navegacao` para 12.
- Itens com 72 de largura e 5 de intervalo, centrados (`justify-center`); a app usa `space-between` com padding 24. Botão central: círculo azul com padding 10 e dado de 50 (70 no total), como hoje.
- **Sem estado ativo desenhado.** A app tem um anel de 2 px no item ativo. Manter (é a única pista visual e o `accessibilityState.selected` já existe).
- Ícones do DS (`icone/sessao`, `icone/personagens`, `icone/editar`, `icone/perfil`, `Dado`) em vez de Lucide. Os Lucide atuais (`CalendarDays`, `Users`, `Pencil`, `User`) são muito parecidos; trocar é opcional.
- Em P1 e P2 a navbar está 29 e 39 px mais acima do que nos outros ecrãs (y=725/715 vs 754): erro no Figma, não copiar.
- Acessibilidade: o toque longo não é descobrível. Dar ao botão `accessibilityActions` (`activate` = Início, `longpress` = "Abrir dados") e `accessibilityHint`.

### 2.2 Header (`ui/Header.tsx`) — três estilos no Figma
1. **Separadores (C1, N4)**: título gótico alinhado à esquerda, sem voltar. Igual ao atual.
2. **Fluxos de campanha (C2–C4)**: "‹" pequeno + título à esquerda. Igual ao atual (o `ChevronLeft`).
3. **Perfil e definições (P3, P4, P8–P12, EX, WATCH, TV)**: "Barra de topo" com voltar (27), título **centrado** em `titulo/l` (36) e um espaçador de 27 à direita. Falta na app.
4. **P2, N5, N6, assistente de criação**: botão voltar **redondo com contorno** (44, o `IconButton`), título à esquerda (N5/N6) ou centrado (P2, criação). Falta.
5. **Personagens**: título centrado, sem voltar.

Proposta: `Header` ganha `align?: 'inicio' | 'centro'` e `back?: boolean | 'circulo'`. Esforço S. Os pontos 3 e 4 são inconsistências do Figma (dois estilos de voltar no mesmo nível de profundidade); vale decidir um.

### 2.3 Divisor no topo (`ui/Screen.tsx`, `ui/Divisor.tsx`)
- Com divisor no topo: Splash, Auth, Login, Registo, A5, Home, C1–C4, onboarding. Igual ao `Screen` atual (`divisor` true por omissão).
- Sem divisor: Ficha, Personagens, P1–P12, EX, WATCH, TV, N5, N6. Na app, P4 (`notificacoes.tsx`) e `personagens/nova.tsx` ainda o mostram.
- **N4 Notas**: o divisor (linha + losango de 10) fica **por baixo do cabeçalho** (y=98–102), não no topo. Precisa de `Screen divisor={false}` + `<Divisor />` depois do `Header`.

### 2.4 Button (`ui/Button.tsx`)
- Variantes `primario`/`contorno` em `l` (65) e `m` (50) batem certo.
- **Nova variante "suave"**: fundo `superficie.campo`, texto `texto.marca` (o "Cancelar" do modal Terminar sessão). Proposta: `variant="suave"`, sem tokens novos.
- O "+ Adicionar Outro Sistema" de P3 usa o contorno duplo do `l` com texto branco: é o `contorno` `l` atual.
- Alturas abaixo de 44 no Figma: "Cancelar" do modal de código (38), "+ Adicionar regra" em C3 (37). Na app ficam a 50 (`m`). Não seguir o Figma aqui.
- "Terminar sessão" (confirmação) aparece como **primário**; a app usa `perigo`. Ver decisões.

### 2.5 Interruptor (novo, `ui/Interruptor.tsx`)
Usado em P3, P4, P9, P10, P12, WATCH e TV. Ligado: trilho `superficie.marca` com o botão em `superficie.fundo`. Desligado: trilho `superficie.campo` com o botão em `texto.secundario`. Tamanhos diferentes no Figma (40×23, 56×31, 38×21): normalizar para um tamanho com área de toque de 44 (a linha inteira tocável, `accessibilityRole="switch"`). Usar o `Switch` nativo com estas cores ou um próprio com Reanimated (150 ms, sem animação com "reduzir movimento"). Esforço S.

### 2.6 Segmented (`ui/Segmented.tsx`) — segunda variante "contida"
- C1 (Todas · Mestre · Jogador): botões separados de 36 com raio 9. Igual ao atual.
- P2 (Jogador · Mestre · Os dois), P4 (1 hora antes · 1 dia antes), P12 (Claro · Escuro · Automático): **trilho** em `superficie.campo` com raio pílula e o segmento ativo em `superficie.marca`; ativo com texto escuro (`sobreMarca`) em P4/P2, claro em P12. Proposta: `variant="contido"`. Esforço S.

### 2.7 Sheet (`ui/Sheet.tsx`)
- Modal centrado (Entrar com código): igual ao atual.
- **Modal no fundo** (Terminar sessão, 851:5278): ancorado em baixo, pega cinzenta de 59×4, ícone num círculo de 65, título gótico, texto, dois botões. Proposta: `Sheet posicao="fundo"`. Esforço S.

### 2.8 ListRow (`ui/ListRow.tsx`)
- Linhas de definições com "›" e valor à direita (P8: "Idioma · Português") batem com `meta` + `chevron`.
- "Terminar sessão" (P8) e "Eliminar conta" (P9) aparecem com o título em **dourado**. Para ações destrutivas faz mais sentido `texto.perigo`. Proposta: `titleTone?: 'principal' | 'marca' | 'perigo'`.
- Linhas com interruptor: `right={<Interruptor/>}` já funciona.
- Linhas com rádio (C2, P11): extrair o `Radio` de `criar.tsx` para `ui/Radio.tsx`.

### 2.9 Outros componentes novos
- **`CampanhaArco`** (Home): arco **largo** (289×165, paisagem) com a capa, o nome ao centro em `corpo/l` e um ornamento por baixo (estrela + dois pontos). Carrossel com o cartão ativo ao centro e os vizinhos a espreitar dos lados (snap). O `ArcCard` atual é vertical (0,78). Proposta: novo componente ou `ArcCard variant="largo"`. A capa existe na BD (`campaigns.cover_url`) mas não está no tipo `Campaign`. M.
- **`NotaCard`** sai de `notas/index.tsx` para `components/`, para a Home o usar. Ganha rodapé "Sessão 12" (texto dourado) + "›". S.
- **`CodigoDigitos`** (WATCH, TV): 4 caixas de 74×55, a ativa com contorno dourado. Um `TextInput` escondido por trás para o teclado e o colar. M.
- **`BarraProgresso`** (P1, WATCH, TV, recursos da Ficha): trilho `superficie.campo`, enchimento `superficie.marca`, 6 de altura. P1 e `BarraRecurso` já a desenham à mão; extrair. S.
- **`Slider`** (P12, tamanho do texto): não há componente. Opções: `@react-native-community/slider` (funciona em Expo, ~100 kB nativo) ou um próprio com `react-native-gesture-handler` + Reanimated (já instalados). Recomendo o próprio, com 3 a 4 paragens (1, 1,1, 1,2, 1,3, que já é o intervalo de `preferences.tamanhoTexto`). M.
- **`Select`** (TV, "Campanha a mostrar" com "⌄"): abrir um `Sheet` com a lista. S.
- **`MenuDados`** (sobreposição): fundo `fixa.preto` a 85%, título "Escolhe o dado" em `display/m` (48), subtítulo `corpo/s`, cinco dados em arco à volta do botão central (d4, d6, **d20** em destaque e maior, d8, d12) e um halo à volta do botão. Reaproveita `DadoBotao`/`Hexagono` de `dados.tsx`. Animação de entrada em leque (250 ms, `duration.base`), desligada com "reduzir movimento". M.

### 2.10 Tokens
Todas as cores e estilos que o Figma usa nestes frames já existem em `@alethea/tokens` (confirmado com `get_variable_defs` em ONBOARDING, Ficha, P12, HOME D e Menu dos Dados). Propostas:

| Token | Valor | Porquê |
|---|---|---|
| `fixa.escurecimentoForte` | `#191514D9` (preto a 85%) | Fundo do Menu dos Dados ("fixa/preto 85%" no nome da camada). O `escurecimento` atual é 60%. |
| `typography.navegacao.fontSize` | 11 → **12** (ou usar `typography.botao`) | A navbar usa `mobile2/botao` (12 Bold). |
| `interruptor` (opcional) | `{ trilhoLigado: superficie.marca, trilhoDesligado: superficie.campo, botaoLigado: superficie.fundo, botaoDesligado: texto.secundario }` | Só se quiserem os estados nomeados; senão usa os tokens que já existem. |
| `spacing.navItem` (opcional) | 72 | Largura fixa dos itens da navbar. |

Nota: `Rotulo` usa 12 SemiBold, mas a HOME D usa `mobile2/rotulo` (14 Bold, `typography.rotulo`) em "NOVO PERSONAGEM / VER TODOS". Os rótulos de secção dos outros ecrãs parecem ter 12. Confirmar no Figma qual é o rótulo oficial.

---

## 3. Ecrã a ecrã

### LOADING (851:2792)
- App: splash nativo do `expo-splash-screen` (`assets/images/splash-icon.png`) enquanto as fontes carregam.
- Diferença: só o símbolo (losango com A) ao centro. Confirmar que o `splash-icon.png` é o símbolo e que o fundo é `#191514`. S.

### SPLASH (851:2794)
- `src/app/index.tsx`. Igual: divisor, símbolo, logótipo, lema e "JOGA · CRIA · DESCOBRE". Nada a fazer.

### ONBOARDING (851:2900) e LOADING com personagens (851:2923 "Dados", 851:2938 "Testes")
- Não existe. Os dois frames "LOADING" com personagens são, na prática, as páginas 2 e 3 do onboarding (mesmo layout, mesmo "Avançar Introdução").
- Layout: divisor; controlos "‹" e "›" redondos (44) em cima; arco grande com estrela (o motivo do `ArcCard`, 337×464) com ilustração (página 1) ou com o botão azul do dado (páginas 2 e 3); título `titulo/xl` (42, Afacad SemiBold); texto `corpo/m` centrado; "Avançar Introdução ›" em baixo à direita (é o "saltar").
- Textos: "Bem-vindo!" / "Organiza as tuas sessões, guarda notas importantes e mantém tudo o que precisas para as tuas campanhas num só lugar."; "Dados" / "Segura o botão de Home para acederes aos dados!"; "Testes" / "Segura o botão do dado na Ficha de Personagem para selecionares a perícia do teste!".
- Implementar: rota `(auth)/onboarding.tsx` ou `(app)/bem-vindo.tsx`, mostrada uma vez (flag no SecureStore). Pager horizontal com Reanimated. A ilustração da página 1 é um asset do Figma (pedir a exportação; não a redesenhar).
- Esforço M.

### AUTH, LOGIN, REG (851:2953, 2960, 2971)
- Iguais à app em layout e textos.
- REG: no Figma, o placeholder do nome de utilizador é "nome@exemplo.pt" (erro do Figma). A app usa "tiago.rola"; manter.

### A5 Recuperar (851:2983)
- `(auth)/recuperar.tsx`. Diferenças:
  - Botão: "Enviar Instruções" (app: "Enviar link").
  - Texto: "…Vamos enviar-te instruções para definires uma nova palavra-passe." (app: "um link").
  - "Voltar ao início de sessão": dourado SemiBold, sem sublinhado (app: secundário sublinhado).
  - Ícone de ajuda em branco (`icone/principal`); a app usa dourado.
- Esforço S.

### HOME ×4 — ver secção 4.

### C1, C1A, C1B (851:3060, 3154, 3236)
- `campanhas/index.tsx`. Iguais: `Segmented`, rótulos "CAMPANHAS ATIVAS / COMO MESTRE / COMO JOGADOR", `ListRow` com estado, "JUNTA-TE A UMA MESA" e os dois botões. Nada a fazer.

### Modal · Entrar com código (851:3621)
- `EntrarComCodigo.tsx` + `Sheet`. Diferenças:
  - O rótulo do campo é "CÓDIGO DE CONVITE" em maiúsculas douradas (estilo `Rotulo`). Na app é o rótulo branco pequeno do `TextField`. Proposta: `TextField labelStyle="rotulo"`.
  - Placeholder "Ex.: D7V-42Q", com traço (app: "Ex.: D7V42Q"). O código já ignora o traço.
  - "Cancelar" com 38 de altura no Figma; manter 50.
- Esforço S.

### C2 Criar · Sistema (851:3323)
- `criar.tsx`, passo 1. Diferenças:
  - A lista divide-se em "**OS TEUS SISTEMAS**" (os de `preferences.sistemas` do perfil) e "**OUTROS**". A app mostra uma lista única "Sistemas".
  - Rádio desenhado como ● / ○ dourados, como o `Radio` atual.
  - "Continuar" fica logo a seguir à lista, dentro do scroll. Na app está fixo em baixo. O fixo é melhor com listas longas; ver decisões.
  - O rótulo "Procurar sistema" está em branco SemiBold, maior que o `corpo/xs` do `TextField`. Vale para C3 e C4 ("Nome da campanha", "Link de convite"). Confirmar se o `TextField` deve usar `corpo/s` SemiBold nos fluxos.
- Esforço S.

### C3 Criar · Detalhes (851:3423)
- Igual ao passo 2 de `criar.tsx` (textos das regras, "Ligado/Desligado", nova regra, "+ Adicionar regra").
- O Figma tem o campo de regra a 39 e o botão a 37; manter os 44/51 atuais. Nada a fazer.

### C4 Convidar (851:3520)
- `campanhas/[id].tsx` com `novo=1`. Diferenças:
  - Novo: campo só de leitura "**Link de convite**" (`alethea.app/c/convite`) + botão contorno "**Copiar link**" antes de "Partilhar…". Precisa de `expo-clipboard` (Expo, pequeno). O domínio `alethea.app` não existe; hoje o link é `alethea://campanhas/entrar?codigo=…`.
  - "NA MESA · 2 DE 3": mostra "x de y". Não há limite de jogadores no backend; ver decisões.
  - Nova linha "**Aprovar quem entra** · Permitir entrada após confirmação · Ligado": não existe no backend (os membros entram logo com o código).
  - **O Figma não tem o campo "Convidar por nome de utilizador"** que a app mostra ao mestre. A linha "Convite enviado · Pendente · Aguardar" está lá, por isso os convites existem. Ver decisões.
- Esforço S (UI) / M com "Aprovar quem entra" no backend.

### Ficha de personagem (851:3637 perícias, 3722 ritual, 3831 lista de rituais, 3924 armas, 4022 arma)
- `personagens/[id].tsx` + `Ficha.tsx`. **Layout novo.** Hoje é uma coluna com scroll (cabeçalho, cartão de atributos, tabela de perícias, rituais, armas, apagar).
- No Figma, o ecrã não faz scroll e tem três zonas:
  1. **Cabeçalho** (y=62): arco de ~78 com estrela, nome em gótico (`titulo/l`), "Pontos de vida 52 / 52" com barra a toda a largura, e por baixo **PE e SAN lado a lado**, cada um com meia barra. As barras são mais grossas (~6) do que as da app (4). Sem "‹" voltar, sem divisor.
  2. **Painel central** (cartão `superficie.cartao`, 358×360) que **pagina na horizontal** (há um indicador dourado em baixo): página Perícias (tabela), página Rituais (lista: ícone, nome, "Normal / Discente / Verdadeiro" com fórmulas), página Armas (lista: nome, "Dano 1d8+16", "Crítico 13/x4"). Tocar num item abre o **detalhe** no mesmo painel: ritual (ícone, nome, etiquetas "Morte" e "Ritual", 3 fórmulas, descrição longa com negritos, botão voltar redondo) e arma (nome, etiquetas "IV", "Corpo-a-corpo", "Impacto", dano, crítico, lista de propriedades, descrição).
  3. **Rodapé com dois cartões**: atributos em hexágonos (3 em cima, 2 em baixo: AGI FOR INT / PRE VIG) e um cartão de ritual em destaque (o mesmo resumo, com o seu próprio indicador de páginas).
- Tabela de perícias: colunas **Perícia · Dado · Bónus · Treino · Outro** (a app tem Perícia · Dado · Bónus · Treino). O "Treino" é um número (+5, +10), não "Treinada". Os nomes têm marcadores "*" e "+" (em Ordem Paranormal: só treinada / penalidade de carga). O modelo `skill` só tem `bonus` e `treinada`; faltam `treino` (número), `outro` e as flags. Ou vai para o `extra`, ou o esquema muda.
- Arma: faltam no modelo `categoria` ("IV"), `tipo` (Impacto), `alcance` (já existe), propriedades e descrição.
- Interação: segundo o onboarding, o **toque longo no botão central** abre a escolha da perícia para o teste. Isso substitui (ou junta-se a) tocar numa linha da tabela.
- Não aparecem no Figma: "Apagar personagem", "+ Perícia", editar recursos. A app tem as três; ver decisões.
- Componentes: `Pager` (FlatList horizontal com `pagingEnabled` + indicador), `TabelaPericias`, `ListaRituais`, `DetalheRitual`, `ListaArmas`, `DetalheArma`, `CartaoAtributos`. `Hexagono`, `BarraRecurso` e `Cartao` reaproveitam-se.
- Desempenho: a tabela tem ~28 perícias. Usar FlatList dentro da página e não um ScrollView com tudo.
- Esforço **L**.

### Personagens (851:4126)
- `personagens/index.tsx`. Quase igual: pesquisa, filtro e "+", grelha 2×N de arcos com nome e sistema por cima da imagem.
- Diferenças: título **centrado** (os outros separadores alinham à esquerda); a grelha está dentro de um retângulo (356×566) que serve de máscara com desvanecimento em baixo; sem divisor (já está assim).
- Esforço S.

### Criação de personagem: Atributos, Origens, Classes, Perícias, Finalização (851:5389, 5463, 5545, 5657, 4389)
- Hoje: `personagens/nova.tsx`, um formulário único (nome, sistema, campanha, origem e classe em texto livre, atributos e recursos com steppers).
- O Figma é um **assistente em 5 passos**, com cabeçalho "Chaos RPG" (o nome do sistema ou da campanha, em gótico centrado) e "‹ ›" redondos:
  1. **Atributos**: banner com a ilustração no topo, "Pontos Restantes: 4", cinco cartões (nome, descrição, valor num hexágono com chevrons «1»), texto de regras em baixo ("Cada atributo começa em 1 e tem 4 pontos para distribuir…"). Regras de Ordem Paranormal: máximo 3, pode baixar um para 0 e ganhar 1 ponto.
  2. **Origens**: "Origens por escolher: 1" + filtro; lista de cartões (nome + "Perícias treinadas: …"); o escolhido fica com fundo dourado.
  3. **Classes**: três painéis dentro de um arco grande (Combatente, Especialista, Ocultista) separados por ornamentos com estrela.
  4. **Perícias**: "Perícias por escolher: 1"; cartões "Percepção (PRE) · Você nota coisas usando os sentidos. · +5".
  5. **Finalização**: arco com "Mudar foto", "Nome", "Descrição (Público)", "História (Privado)", botão "Criar Personagem".
- Tudo isto é específico de **Ordem Paranormal** (origens, classes, perícias, regras de pontos). A app diz-se "para qualquer sistema". Precisa de um catálogo de origens, classes e perícias (estático em `lib/` ou num endpoint). O modelo não tem `descricao` nem `historia` (pode ir para `extra`). "Mudar foto" exige `expo-image-picker` (Expo) e um sítio para guardar a imagem; o backend não tem upload.
- Faltam no assistente os recursos (PV, PE, SAN), que em OP se calculam a partir da classe e do VIG/PRE. Hoje a app pede-os à mão.
- Esforço **L**.

### Menu dos Dados v2 (851:5955)
- Hoje: `(app)/dados.tsx`, um ecrã inteiro com histórico, arco de 5 dados, quantidade, d10/d100, expressão e "Lançar expressão".
- No Figma é uma **sobreposição** sobre o ecrã atual (aberta com o toque longo no botão central): fundo escuro a 85%, "Escolhe o dado", "Toca num dado para rolar · toca fora para fechar", 5 dados em arco à volta do botão central com halo.
- O Figma não tem histórico, quantidade, d10/d100, expressão livre, nem o ecrã de resultado. Na app, o resultado é o `ResultadoDado` (Sheet); pode continuar.
- Esforço M (overlay) + decidir o destino do ecrã atual.

### P1 Perfil (851:4196)
- `perfil/index.tsx`. Igual: arco, nome dourado em gótico, "@tiago.rola · Jogador desde 2025", "Perfil completo 70%", três números, cinco linhas.
- Muda só a navegação: "Editar perfil", "Sistemas de jogo", "Ligar extensão" (agora com valor "Relógio ligado") e "Definições" passam a abrir **ecrãs** (P2, P3, EX, P8) em vez de `Sheet`s.
- "Terminar sessão" deixa de estar em P1 (passa para P8, com confirmação).
- Esforço S.

### P2 Editar perfil (851:4306)
- Hoje é um `Sheet` só com "Nome a mostrar".
- Figma: ecrã próprio com voltar redondo e título centrado; arco + "Mudar foto"; campos **Nome**, **Nome de Utilizador** (@tiago.rola), **Bio** (multilinha); "**Na mesa sou**" com `Segmented` contido (Jogador · Mestre · Os dois); "Guardar Alterações" (45 de altura no Figma; usar `m` 50).
- Backend: `PATCH /users/me` só aceita `displayName` e `preferences`. Faltam `bio`, avatar e papel preferido (este pode ir para `preferences`). Mudar o username tem implicações (os membros das campanhas guardam `username`).
- Nova rota: `perfil/editar.tsx`. Esforço M.

### P3 Sistemas de jogo (851:4402)
- Hoje: `Sheet` com chips. Figma: ecrã próprio "OS MEUS SISTEMAS" com uma linha por sistema e um **interruptor**, e "+ Adicionar Outro Sistema" (contorno `l`).
- Dados: `preferences.sistemas` já existe. "Adicionar outro" precisa de um campo de texto (Sheet).
- Rota `perfil/sistemas.tsx`. Esforço S/M.

### P4 Notificações (851:4492)
- **Muda de sentido.** Na app, P4 é a caixa de avisos (lista de notificações, marcar como lidas). No Figma, P4 são **preferências**:
  - SESSÕES: "Lembrete antes da sessão" + Segmented "1 hora antes / 1 dia antes"; "Convites para campanhas".
  - NA MESA: "É a minha vez no combate", "Mensagens do mestre", "Pedidos de teste".
  - EXTENSÕES: "Vibrar no relógio", "Mostrar avisos na TV da mesa".
- O Drafts3 não tem nenhum ecrã para a **lista** de avisos. Ver decisões.
- Backend: as preferências podem ir para `preferences.notificacoes` (o zod do Auth não as aceita hoje). "É a minha vez", "Mensagens do mestre" e "Pedidos de teste" dependem da Mesa em tempo real, que ainda não existe.
- Esforço M.

### EX Ligar extensão (851:4592)
- Não existe (a linha em P1 diz "Relógio e TV em breve").
- Figma: título centrado, texto em itálico "Leva a mesa para lá do telemóvel…", dois **cartões com borda** (Relógio: ícone, "Ligado · Galaxy Watch", texto, "Emparelhar outro relógio" em contorno; TV da mesa: "Não ligada", texto, "Ligar à TV" primário) e o link "Como funcionam as extensões?".
- Esforço S (UI).

### WATCH Emparelhar o relógio (851:4683)
- Não existe. "PASSO 2 DE 3" + barra de progresso; cartão com o ícone do relógio, "À procura…", "Liga a tua aventura ao pulso"; "Código de emparelhamento" com 4 dígitos; interruptor "Vibrar quando for a minha vez"; "Emparelhar"; nota sobre o Bluetooth.
- Os passos 1 e 3 não estão desenhados. Não há backend nem app de relógio; o CLAUDE.md prevê notificações para o relógio com Expo Notifications, sem emparelhamento.
- "A procura..." deve ser "À procura…" (erro no Figma).
- Esforço M (só UI) / L (a sério).

### TV Emparelhar a TV (851:4776)
- Não existe. "LIGAÇÃO À TV" + barra; 4 dígitos; "Ler código QR com a câmara" (precisa de `expo-camera`); "CAMPANHA A MOSTRAR" (select); "O QUE APARECE NA TV" (Ordem de iniciativa, Resultados dos dados, Vida dos inimigos); "Ligar à TV".
- Depende da Vista TV (T1–T5, Expo web) e do tempo real, que estão por fazer.
- Esforço M (UI) / L (a sério).

### P8 Definições (851:2801)
- Hoje: `Sheet` com Tema e Conta. Figma: ecrã próprio.
  - CONTA: Conta e palavra-passe ›, Privacidade ›, Idioma (Português) ›.
  - APP: Tema & acessibilidade ›, Sobre a app ›, Terminar sessão › (dourado).
- O frame "Terminar sessão" (851:5278) mostra ainda "Ajuda & regras rápidas", que não aparece em P8. Ver decisões.
- Rota `perfil/definicoes.tsx`. Esforço S.

### P9 Conta e palavra-passe (851:4875)
- Não existe. DADOS DA CONTA: Email (campo), Nome de utilizador (@tiago.rola). SEGURANÇA: Alterar palavra-passe ›, Autenticação em dois fatores (interruptor), Dispositivos com sessão iniciada ›. GESTÃO DE CONTA: Desativar conta ›, Eliminar conta ›.
- Backend: o Auth não tem mudar palavra-passe, 2FA nem sessões por dispositivo. "Eliminar conta" pode já existir (há o evento `utilizador.eliminado`); confirmar o endpoint.
- Há um frame solto "Linha · Alterar palavra-passe" (864:2765) na página.
- Esforço M (UI parcial, com as linhas sem backend desativadas).

### P10 Privacidade (851:4978)
- Não existe. VISIBILIDADE (Perfil público, Mostrar personagens, Mostrar campanhas), INTERAÇÕES (Convites para campanhas, Mensagens de outros jogadores), DADOS PESSOAIS (Descarregar os meus dados ›, Política de privacidade ›). Não há perfis públicos nem mensagens no produto.
- Esforço S (UI) / com backend M.

### P11 Idioma (851:5084)
- Não existe. Lista com rádio (Português · Português (Portugal), English, Español, Français) + duas notas.
- `preferences.idioma` aceita `pt-PT` e `en`. A app não tem i18n: todas as strings estão escritas no código.
- Esforço S (só o ecrã) / L (traduzir a app).

### P12 Tema & acessibilidade (851:5175)
- Hoje: uma linha "Tema" que alterna claro/escuro.
- Figma:
  - TEMA: Segmented contido Claro · Escuro · **Automático** (a app só tem dois; Automático segue o sistema com `useColorScheme`).
  - TAMANHO DO TEXTO: slider de A a A, com pré-visualização. O backend já tem `tamanhoTexto` (1–1,3), mas o `Text` não aplica nenhuma escala.
  - ACESSIBILIDADE: Reduzir animações, Alto contraste, Texto em negrito, Vibrar ao rolar os dados.
- "Alto contraste" exige um terceiro conjunto de cores em `@alethea/tokens`. "Reduzir animações" deve somar-se ao `AccessibilityInfo.isReduceMotionEnabled` do sistema.
- O texto de pré-visualização diz "Role um d20…" (pt-BR); deve ser "Rola um d20…".
- Esforço M (L com alto contraste).

### Terminar sessão (851:5278)
- Hoje: botão perigo em P1 que sai sem perguntar.
- Figma: P8 por baixo, escurecido, e um **modal no fundo** com ícone de sair, "Terminar sessão?", "Tens a certeza de que queres sair da tua conta?", "Terminar sessão" (primário) e "Cancelar" (botão suave).
- Esforço S.

### N4 Notas (851:5739)
- `notas/index.tsx`. Diferenças:
  - O divisor fica por baixo do cabeçalho "Notas · 4 NOTAS" (não no topo).
  - À direita da pesquisa está o botão **filtrar**, não o "+". O "+ **Nova nota**" passa para o fim da lista (ícone + texto).
  - Os chips não têm "Pessoais" (só Todas + campanhas). Os chips têm 25 de altura; precisam de `hitSlop` para chegar a 44.
  - Cartão: igual ao `NotaCard` (moldura dupla, etiqueta, data, título gótico, excerto), mais o rodapé "**Sessão 12**". As notas não estão ligadas a sessões no backend (a tabela `notes` não tem `session_id`).
  - Retângulo "Fundo da navbar (fixo)" de 125 de altura: a lista passa por baixo da navbar, que tem fundo opaco.
- Esforço S (M com a ligação à sessão).

### N5 Nova nota / N6 Editar nota (851:5829, 851:5892)
- `NotaForm.tsx`. Diferenças:
  - Voltar **redondo** (36, abaixo dos 44) em vez do chevron.
  - Sem divisor no topo (já está assim).
  - O rótulo "CAMPANHA" aparece também em **editar**. Na app só aparece em nova (o `PATCH` não muda a campanha).
  - Sem chip "Pessoal".
  - Rótulo "Titulo" sem acento (erro no Figma; manter "Título").
  - N6: botão "**Aleterar nota**" (erro no Figma; usar "Guardar alterações" ou "Alterar nota"). **Não tem "Apagar nota"**, que a app tem.
- Esforço S.

---

## 4. HOME: as 4 variantes (para escolher)

Folha lado a lado: `draft3-shots/folhas/sheet-home.png`. Individuais: `home-a_851-2992.png`, `home-b_871-13923.png`, `home-c_872-14203.png`, `home-d_873-3029.png`.

O que todas têm: divisor + logótipo horizontal no topo; carrossel de campanhas com o **arco largo** (`CampanhaArco`, novo) com o nome ao centro e o ornamento por baixo, os vizinhos a espreitar dos lados; a navbar nova. Nenhuma corresponde ao ecrã atual (hoje: "Personagens" com arcos de 110 e "Campanhas" com arcos verticais de 220).

| | A (851:2992) | B (871:13923) | C (872:14203) | D (873:3029) |
|---|---|---|---|---|
| Ordem | Personagens → Campanhas | Campanhas → Personagens | Personagem + nota → Campanhas | Campanhas → Nota → Personagens |
| Personagens | carrossel grande (170×234), **sem título** | título + carrossel (142×195) | uma só personagem (144×197) ao lado da nota | título + carrossel pequeno (110×152) numa faixa, com "NOVO PERSONAGEM" e "VER TODOS" |
| Campanhas | título + carrossel | título + carrossel | título + carrossel | título + carrossel |
| Nota da última sessão | não | não | sim, cartão estreito (189), título cortado | sim, cartão largo (284), legível |
| Ações | não | não | não | sim (criar / ver todos) |
| Densidade | baixa | média | média | alta |

Leitura de designer:
- **A** dá o protagonismo à personagem (bom para quem joga numa só mesa), mas a falta do título "Personagens" quebra o padrão das secções.
- **B** é a mais limpa e a mais próxima da app atual (só inverte a ordem e troca os arcos).
- **C** junta "quem sou" e "o que aconteceu", que é a pergunta certa ao abrir a app antes da sessão. Mas o cartão da nota fica apertado e corta o título; e se houver várias personagens, qual aparece?
- **D** é a mais útil (retoma a última sessão e tem ações), mas tem três blocos e personagens pequenas. É a que pede mais estados: sem notas, sem personagens, sem campanhas.

**Recomendação: D**, com duas regras. O cartão da nota só aparece se houver uma nota recente (senão a secção encolhe). "VER TODOS" usa o mesmo estilo de rótulo que o resto da app (corrigir "Novo Personagem" para "Nova personagem", já que em pt-PT a palavra é feminina). Se quiserem menos trabalho e menos risco, **B**.

Esforço: B → M (`CampanhaArco` + carrossel); D → M+ (mais o `NotaCard` partilhado e uma query da última nota).

---

## 5. Problemas no Figma (corrigir à mão, se quiserem)

- N6: "Aleterar nota" → "Alterar nota" (ou "Guardar alterações").
- N5/N6: "Titulo" → "Título".
- REG: o placeholder do nome de utilizador é "nome@exemplo.pt".
- WATCH: "A procura..." → "À procura…".
- P12: "Role um d20…" → "Rola um d20…".
- Assistente de criação em pt-BR: "O que seu personagem fazia…", "Você nota coisas…", "treinamento", "Define o que você faz", "indica o treinamento recebeste" (falta "que").
- HOME D: "Novo Personagem" → "Nova personagem" (a app usa "personagem" no feminino).
- Navbar em P1/P2 desalinhada (y=725/715 em vez de 754).
- Alvos de toque abaixo de 44: "Cancelar" (38), "+ Adicionar regra" (37), chips de N4 (25), voltar de N5/N6 (36), "‹" de C2 (18×35).
- "Terminar sessão" e "Eliminar conta" em dourado; as ações destrutivas deviam usar o tom de perigo.
- Três estilos de "voltar" (chevron solto à esquerda, chevron com título centrado, círculo com contorno) em ecrãs do mesmo nível.

---

## 6. Ordem de implementação sugerida

**Fase 1: componentes partilhados (antes de tocar nos ecrãs)**
1. Tokens: `fixa.escurecimentoForte`; `navegacao` a 12 (ou usar `botao`).
2. `NavBar`: Home ao centro, toque longo para os dados, ações de acessibilidade, rótulos 12. Mudar `(app)/_layout.tsx` (a tab `dados` deixa de estar na barra).
3. `MenuDados` (overlay) a partir de `dados.tsx` + `ResultadoDado`.
4. `Header` (`align`, `back="circulo"`), `Interruptor`, `Segmented variant="contido"`, `Radio` em `ui`, `Button variant="suave"`, `Sheet posicao="fundo"`, `ListRow titleTone`, `BarraProgresso`.
5. `CampanhaArco` + carrossel com snap; `NotaCard` passa para `components/`.

**Fase 2: ecrãs que já existem**
6. HOME (a variante escolhida).
7. N4/N5/N6 (divisor, filtro, "Nova nota" no fim, voltar redondo, rodapé da sessão se o backend o tiver).
8. P1 → rotas próprias: P2 `perfil/editar`, P3 `perfil/sistemas`, P8 `perfil/definicoes`, Terminar sessão com confirmação, P12 `perfil/tema` (tema Automático + tamanho do texto aplicado no `Text`).
9. P4: decidir preferências vs caixa de avisos (ver decisões) e ajustar `notificacoes.tsx`.
10. Pequenos acertos: A5, modal do código, C2 (secções), C4 (link + copiar), Personagens (título centrado).
11. Ficha (L): pager central, tabela com Treino/Outro, detalhe de ritual e de arma, cartões do rodapé.

**Fase 3: ecrãs novos**
12. Onboarding (3 páginas, uma vez).
13. Assistente de criação de personagem (L, só para Ordem Paranormal; mantém o formulário genérico para os outros sistemas).
14. EX, P9, P10, P11 (UI, com as opções sem backend desativadas e marcadas como "em breve").
15. WATCH e TV, quando houver tempo real e a Vista TV (prioridades 1 e 4 do CLAUDE.md).

---

## 7. Dependências novas possíveis

| Pacote | Para quê | Expo | Peso |
|---|---|---|---|
| `expo-clipboard` | Copiar link (C4) | sim, SDK 58 | pequeno |
| `expo-image-picker` | Mudar foto (P2, Finalização) | sim | médio (nativo) |
| `expo-camera` | Ler QR da TV | sim | médio (nativo) |
| `expo-haptics` | "Vibrar ao rolar os dados" | sim | pequeno |
| `@react-native-community/slider` | Tamanho do texto (alternativa: um próprio com gesture-handler) | sim | pequeno |

Reanimated e gesture-handler já estão instalados (pager, overlay dos dados, interruptor).

---

## 8. Limites desta auditoria

- A app não foi posta a correr; as diferenças são entre o Figma e o código. Pode haver pormenores de espaçamento que só se veem no dispositivo.
- Não foi possível carregar o skill `figma-design-to-code` (não está disponível nesta sessão nem como recurso). Usei um único `get_design_context` (na navbar, 851:4305), só para medir; nada do código gerado foi copiado.
- Não li as interações do protótipo (a ferramenta `get_interaction_context` não estava disponível). Por isso, "toque longo = dados" vem dos textos do onboarding e do nome da instância, não das ligações do protótipo.
- Os passos 1 e 3 do relógio e da TV, o ecrã de resultado do dado e a lista de avisos não existem no Drafts3.
