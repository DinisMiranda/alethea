# Design: campanha pronta a jogar (S6), ficha genérica (S3) e assistente de criação (S4)

> Dezembro de 2026. Referência visual: Figma "Drafts3!!!" (851:2791) e Design System 2, só de leitura.
> Protótipos em `design/sistemas/`: abre `quadro.html` no browser (mostra cada ecrã a 402 e a 1280 de largura). `tokens.css` é gerado de `packages/tokens` com `node design/sistemas/gerar-tokens.mjs > design/sistemas/tokens.css`.

## Direção

**Quem usa e quando.** Um grupo de amigos à volta de uma mesa, à noite, com luz baixa e o telemóvel pousado ao lado dos dados. Olham para o ecrã de relance, entre duas falas. O mestre prepara a campanha antes, à secretária (PC ou iPad). O jogador novo chega sem saber as regras e quer saber o que fazer a seguir.

**Escolhida: livro de regras com rubricas + notação nativa de cada sistema.**
- O dourado funciona como a tinta vermelha dos copistas: marca onde começa cada secção, o estado ativo e a ação principal, e mais nada. O resto é tinta clara sobre fundo escuro, separado por filetes (`borda.subtil`), não por cartões iguais.
- Cada sistema aparece na notação que os jogadores já conhecem do papel: pontos em Vampiro, modificador sobre pontuação em D&D, valor/metade/quinto em Cthulhu, hexágono em Ordem. A app não força tudo para uma barra.
- O vermelho (`fixa.vermelhoDado`) só aparece onde há sangue: a Fome e os dados de Fome em Vampiro.

**Referências e o que tirei de cada uma**
- [Getty: How to Break Down a Page like a Medievalist](https://www.getty.edu/news/breaking-down-a-page-like-a-medievalist): a rubrica marca o início das secções; daí o dourado só em títulos de secção e no estado ativo.
- [Harvard: Features of a Manuscript Page](https://chaucer.fas.harvard.edu/features-manuscript-page): a página regrada antes da escrita; daí as tabelas de referência com filetes finos e alinhamento a dois lados, sem caixas.
- [Nottingham: Laying out the text](https://nottingham.ac.uk/manuscriptsandspecialcollections/researchguidance/medievalbooks/layingoutthetext.aspx): texto principal e glosa na margem; daí a coluna direita do ecrã largo, com o guia ao lado da mesa.
- [Chaosium: fichas de Call of Cthulhu](https://chaosium.com/cthulhu-character-sheets) e o [resumo de metade e quinto do Roll20](https://roll20.net/compendium/coc/Part%20One%20Investigator%20Characteristics): a célula com o valor e as duas frações por baixo; usada nos atributos e perícias de CoC.
- [Ficha de Vampiro V5 (modelo no Miro)](https://miro.com/miroverse/vampire-edition-character-sheet): os traços em pontos de 1 a 5 e as caixas de dano e Fome; daí os pontos e os quadrados.
- Figma Drafts3, "Atributos" (851:5389) e "Classes" (851:5545): o seletor ‹ valor › em hexágono e a escolha em arco com estrela; reaproveitados no assistente.

**Direções que ficaram de fora**
- *Mesa física* (fichas e cartas como objetos, com textura e sombra): bonita, mas pesada no telemóvel e contrária ao DS2, que é plano.
- *Painel de controlo* (cartões de métricas, gráficos de progresso): lê-se depressa, mas parece um produto de escritório e apaga o tom de cada sistema.

## Regras transversais

- **Componentes:** `Screen`, `Header`, `Text`, `Rotulo`, `Button`, `ListRow`, `Segmented` (`contido`), `Chip`, `ChipRow`, `Sheet`, `Grelha`, `BarraProgresso`, `Interruptor`, `Radio`, `Hexagono`, `ArcCard`, `ResultadoDado`. Nada de hex nos ecrãs.
- **Títulos de secção:** `nome/s` (Grenze 22) com um `Rotulo` à direita para a contagem ("3 de 6"). Separação entre secções: `spacing.xl`; dentro da secção: filetes de 1 com `borda.subtil`.
- **Larguras:** compacto (menos de 600) numa coluna; médio (600 a 1023) na coluna `LARGURA.texto` (560) centrada, com rail; largo (1024 ou mais) com duas colunas dentro de `LARGURA.lista` (1040), principal 3fr e glosa 2fr, `gap` `spacing.xl`.
- **Motion:** só onde dá feedback. Marcar um item: o quadrado enche em `duration.rapida` (150). Mudar de tab: sem deslizar, troca direta. Resultado do dado: o número entra com escala 0,9→1 em `duration.base` (250), `Easing.out(Easing.cubic)`. Com "reduzir movimento" (`useTheme().reduzirMovimento`), nada anima.
- **Estados em todos os ecrãs:** a carregar = esqueleto das secções (blocos `superficie.campo` com a altura real, sem shimmer) e `ActivityIndicator` só no botão que espera; erro = frase em `texto.secundario` + botão `contorno` "Tentar outra vez"; vazio = frase que diz o que fazer, com a ação a seguir.
- **Acessibilidade:** alvos de 44 ou mais (o `Chip` tem 30 de altura: dar `hitSlop` de 7 em cima e em baixo); pontos e quadrados agrupados num só elemento com `accessibilityRole="adjustable"` e `accessibilityValue` ("Fome 2 de 5"), com `accessibilityActions` increment/decrement; a cor nunca é a única pista (grau do resultado escrito por extenso, ficha pronta com texto).

---

## S6 · Campanha pronta a jogar (`campanhas/[id].tsx`)

Protótipo: `design/sistemas/s6-campanha.html` (`?papel=jogador` para a vista de jogador).

**Ideia:** a página responde a "estamos prontos para jogar?". O topo mostra três marcas (Sessão zero, Fichas, Próxima sessão) que são também atalhos para a secção.

### Estrutura

1. **Cabeçalho:** `Header` com voltar e o nome da campanha. Por baixo: `Rotulo` "D&D 5e (2024) · Ativa" e a descrição em `corpo/s` secundário.
2. **Prontidão:** uma linha com três colunas separadas por filetes verticais. Cada coluna: `Rotulo` (Sessão zero / Fichas / Próxima), valor em `nome/s` ("4 de 6", "2 de 3", "Sex 19"). A que falta fica em `texto.secundario`; a que está feita leva um losango de 7 dourado (o mesmo do `Divisor`). Tocar faz scroll até à secção (compacto) ou muda de tab.
3. **Compacto e médio:** `Segmented contido` com **A mesa** e **O jogo**.
   - *A mesa:* Próxima sessão, Sessão zero, Mesa (membros), Convite, Notas recentes.
   - *O jogo:* Sistema e guia, Para ti (mestre ou jogador), Regras da casa, Referências.
4. **Largo:** sem tabs. Coluna principal = A mesa; coluna da direita = O jogo, com `position: sticky` na web (no nativo, scroll normal).

### Secções

- **Próxima sessão.** Data em `titulo/m` gótico ("Sexta, 19 de dezembro") e hora + "daqui a 6 dias" em `corpo/s`. Presença: `Segmented contido` "Vou" / "Não vou" (a API só tem `presente` e `ausente`; sem resposta = nenhum ativo). Por baixo, os nomes de quem vai em `corpo/s`. Mestre: `Button contorno m` "Agendar sessão" abre `Sheet` com título, data e hora. Vazio: "Ainda não há sessão marcada." + (mestre) "Agendar a primeira".
- **Sessão zero.** Checklist: os itens de `guia.sessaoZero` do sistema + três fixos (Tom, Limites, Frequência). Cada item é uma `ListRow` com `accessibilityRole="checkbox"` e um quadrado de 22 à direita (contorno `borda.marca`, cheio `superficie.marca` com visto `icone.sobreMarca`). Itens feitos: texto em `texto.secundario`, sem riscar. Tom, Limites e Frequência mostram o valor guardado como subtítulo e o mestre edita-os numa `Sheet` com `TextField` (Frequência com `ChipRow`: Semanal, Quinzenal, Mensal). Jogador: só lê; os quadrados não são tocáveis e a secção diz "O mestre marca o que ficou combinado." Guarda com debounce de 600 ms em `PATCH /campaigns/:id` `{ sessaoZero }`; erro = o quadrado volta atrás e aparece a frase de erro por baixo da secção.
- **Mesa.** `ListRow` por membro: título = nome (ou "Tu"), subtítulo = "Mestre" ou o nome da personagem e a classe, meta = estado: "Ficha pronta" (`texto.sucesso`) ou "Sem ficha" (`texto.secundario`). Se fores tu e não tiveres ficha: a linha leva `Button primario m` "Criar personagem" por baixo, que abre o assistente com a campanha já escolhida. Tocar numa ficha pronta abre a ficha (só leitura se não for tua).
- **Convite** (mestre): o bloco atual do código (`superficie.campo`, código em `titulo/s` com espaçamento) + Copiar / Partilhar + convidar por nome. Jogador: só o código, sem ações de convite.
- **Notas recentes:** as 3 últimas com `NotaCard` compacto; "Ver todas" leva a `/notas?campanha=id`. Vazio: "Sem notas desta campanha."
- **Sistema e guia:** nome e edição em `nome/s`, resumo em `corpo/m`. "Como se joga" numa lista numerada: números em Grenze dourado (a rubrica), texto em `corpo/s`. Licença em `legenda` no fim.
- **Para ti:** título "Para o mestre" ou "Para os jogadores" conforme o papel, com `guia.mestre` ou `guia.jogadores`. Mesma lista numerada.
- **Regras da casa:** `ListRow` com o texto e "Ligada"/"Desligada" em meta. Mestre edita com `Interruptor`. Vazio: "Sem regras da casa."
- **Referências:** cada `referencias[i]` é uma tabela regrada: título em `Rotulo`, linhas de 36 com rótulo à esquerda e valor à direita em `AfacadFlux_600SemiBold`, filete `borda.subtil`. Sem cartão à volta. No compacto, cada tabela fecha-se num acordeão (aberta a primeira).

### Estados

- A carregar: prontidão e as duas primeiras secções em esqueleto.
- Erro ao abrir: "Não foi possível abrir esta campanha." + "Tentar outra vez".
- Sem catálogo (sistema desconhecido): O jogo mostra só Regras da casa e a frase "Este sistema ainda não tem guia na Alethea."

### Acessibilidade

- A prontidão lê-se como um grupo: "Sessão zero 4 de 6; fichas 2 de 3; próxima sessão sexta, 19 de dezembro".
- As tabs são `tablist`; no largo, cada coluna tem um `accessibilityRole="header"` no topo.

---

## S3 · Ficha genérica (`personagens/[id].tsx`, `components/Ficha.tsx`)

Protótipo: `design/sistemas/s3-ficha.html?sistema=dnd5e|vtm5|coc7|ordem`.

### Cabeçalho

`ArcCard` (92) + nome em `titulo/m` gótico + linha "Clã · Predador · Sistema" + recursos. Os recursos vêm de `catalogo.recursos` (ordem do catálogo, só os que a ficha tem), cada um desenhado pela sua **forma**:

| Forma | Quando | Desenho |
|---|---|---|
| `barra` | máximo acima de 10 (PV, SAN, PE, Sorte) | a `BarraRecurso` atual, genérica: ícone por chave, nome do catálogo, "atual / máximo" |
| `quadrados` | Fome (0 a 5) e Vitalidade/Vontade em Vampiro | quadrados de 18 com 4 de intervalo; cheio = `fixa.vermelhoDado` na Fome, `superficie.marca` nos outros; vazio = contorno `borda.subtil` |
| `pontos` | máximo até 10 sem ser dano (Humanidade, Potência) | círculos de 12; cheio `superficie.marca` |

Até 3 recursos ficam ao lado do retrato, numa coluna. Com 4 ou mais (Vampiro, Cthulhu), o lado do retrato fica só com o nome e a linha, e os recursos passam para uma grelha de 2 colunas a toda a largura, por baixo (4 colunas no largo). Assim "Força de Vontade" nunca quebra em duas linhas.

Proposta: acrescentar `forma?: 'barra' | 'quadrados' | 'pontos'` a `Recurso` em `lib/sistemas/tipos.ts` (por omissão, barra se o máximo for maior que 10, senão pontos). Tocar abre a `Sheet` de recurso atual, com o mesmo desenho em grande e −1 / +1 (Fome e pontos) ou −5 −1 +1 +5 (barras).

### Atributos (cartão "Atributos")

- **Ordem:** `Hexagono` 58 com o valor, como hoje.
- **D&D:** `Hexagono` 58 com o **modificador** ("+3") e a pontuação ("16") num pequeno `corpo/xs` por baixo da sigla. Lança 1d20 + mod.
- **Vampiro:** grelha 3 × 3 (Físicos / Sociais / Mentais, com `Rotulo` por coluna), cada linha: sigla + 5 pontos de 10. Tocar escolhe o atributo para o teste (fica com contorno dourado) e abre a lista de perícias para juntar.
- **Cthulhu:** célula com o valor em `nome/s` ("65") e, por baixo, duas metades com "½ 32" e "⅕ 13" em `corpo/xs` secundário, separadas por um filete. Em grelha de 4 no compacto e 8 no largo.

### Perícias

`ListRow` compacta (min 48, não 64, para caber a lista) com o nome e à direita a notação do sistema: D&D = marca de proficiência (círculo vazio, cheio, ou duplo para especialização) + bónus total "+5"; Vampiro = 5 pontos; Cthulhu = "60 %" + "½ 30 · ⅕ 12"; Ordem = bónus e treino como hoje. `SearchBar` no topo quando há mais de 12 perícias. Tocar abre a **Sheet de teste**.

### Sheet de teste

Título = nome da perícia; subtítulo com o que se vai lançar ("1d20 + 5", "6 dados · 2 de Fome", "≤ 60"). Opções por `resolucao.modo`:

- `d20`: `Segmented contido` Desvantagem / Normal / Vantagem (Normal por omissão). CD opcional em `ChipRow` (5, 10, 15, 20, 25, 30, sem CD).
- `d100`: passo −2 … +2 com rótulo "2 de penalização · 1 de penalização · Normal · 1 de bónus · 2 de bónus" (botões −/+ de 44 e o texto ao meio).
- `pool`: atributo em `ChipRow` (o par habitual vem escolhido); linha só de leitura "Fome 2: dois dos seis dados são de Fome", com dois quadrados vermelhos; dificuldade em `ChipRow` 1 a 6.
- `ordem`: sem opções; mostra "2d20, fica o maior + 5".

`Button primario m` "Lançar". O pedido leva os campos opcionais de `POST /dice/rolls` (`advantage`, `bonusDice`, `penaltyDice`, `hunger`, `difficulty`).

### Resultado (`ResultadoDado`, alargado)

Total em `numero/l`; por baixo o **grau** por extenso em `titulo/xs` e numa cor do tom:

| Grau | Texto | Tom |
|---|---|---|
| `sucesso_critico`, `critico` | Sucesso crítico / Crítico | `texto.marca` + losangos dos dois lados |
| `extremo`, `dificil`, `normal`, `sucesso` | Sucesso extremo / difícil / normal / Sucesso | `texto.sucesso` |
| `falha` | Falha | `texto.secundario` |
| `falha_critica`, `desastre` | Falha crítica / Desastre | `texto.perigo` |
| `critico_confuso` | Crítico confuso | `texto.aviso` |
| `falha_bestial` | Falha bestial | `texto.perigo` |

Em `pool`, o total passa a ser os **sucessos** ("4 sucessos") e os dados aparecem como quadrados de 32 com a face: normais com contorno dourado, de Fome com fundo `fixa.vermelhoDado`; os 10 com losango, os 1 de Fome com contorno `texto.perigo`. Em `d100` mostra "alvo 60 · difícil 30 · extremo 12" com o patamar atingido sublinhado. Em `d20` com vantagem, os dois d20 com o descartado a 40 % de opacidade.

Proposta de token: `fixa.vermelhoDadoTexto` não é preciso; o texto sobre `vermelhoDado` usa `fixa.branco` (contraste 7,9:1).

### Médio e largo

- Médio: coluna de 560, igual ao compacto.
- Largo: cabeçalho a toda a largura; por baixo, duas colunas: esquerda (2fr) Atributos e Recursos em grande, direita (3fr) Perícias em lista; Rituais/Armas/Disciplinas por baixo, em `Grelha` de 2. O resultado do dado abre em `Sheet` centrada.

### Estados

- A carregar: esqueleto do cabeçalho e de 6 linhas de perícia.
- Ficha sem perícias: "Sem perícias. Acrescenta a primeira." + "+ Perícia".
- Lançamento a falhar (Dados em baixo, 503): a Sheet de teste fica aberta e mostra "O serviço de dados não respondeu. Tenta outra vez." por cima do botão.
- Sem rede (RNF06): o teste lança localmente e a Sheet diz "Lançado sem ligação: só tu vês."

### Acessibilidade

- Pontos: um elemento por traço, "Destreza, 3 de 5". Quadrados de Fome: "Fome, 2 de 5, ajustável".
- O resultado tem `accessibilityLiveRegion="assertive"` e lê "Saiu 17: sucesso" ou "4 sucessos, crítico confuso".

---

## S4 · Assistente de criação genérico (`personagens/assistente/[passo]`)

Protótipo: `design/sistemas/s4-assistente.html?passo=…` (passos de exemplo dos três sistemas).

### Moldura de todos os passos (segue o Figma 851:5389 e 851:5545)

- Topo: voltar redondo, nome do sistema em `titulo/m` gótico ao centro, "Seguinte" redondo (`IconButton` com seta, 44) à direita. O Seguinte fica desativado enquanto `problemas…()` não devolver uma lista vazia.
- Por baixo do topo, o progresso: um segmento de 3 de altura por passo, cheio a `superficie.marca` nos feitos, e "Passo 3 de 7" em `Rotulo`.
- Fundo do ecrã: título do passo em `titulo/xl` e a ajuda em `corpo/s` centrada, como no Figma. A primeira linha de problema aparece aí em `texto.aviso` ("Ainda tens 1 ponto para gastar.").
- Rascunho guardado a cada mudança (`lib/assistente/rascunho.ts`, AsyncStorage); voltar não perde nada.

### Passos

1. **Identidade:** nome, conceito (`TextField`), retrato (`EscolherArte`).
2. **Escolha** (`catalogo.escolhas`, um passo por escolha): até 4 opções, arco do Figma (Classes). Com mais de 4, lista de cartões: nome em `nome/s`, descrição em `corpo/s`; o escolhido tem contorno duplo dourado e abre os `detalhes` em linhas com losango. `Radio` à direita, `accessibilityRole="radio"`.
3. **Atributos: distribuir pontos (Ordem).** Linhas do Figma: nome + descrição + ‹ `Hexagono` ›. Contador "Pontos restantes: 1" no topo. O ‹ desativa a 0 (ou a 1 se já houver um a 0); o › desativa a 3 ou sem pontos.
4. **Atributos: D&D.** `Segmented contido` Matriz / Compra / Dados.
   - Matriz: fila de seis fichas (15 14 13 12 10 8). Toca num atributo, depois numa ficha; a ficha usada fica esbatida. Cada linha mostra a pontuação e o modificador.
   - Compra: linhas com − valor + e o custo; "27 pontos · 3 por gastar" no topo.
   - Dados: botão "Lançar 4d6, fica com os 3 maiores" por atributo.
5. **Aumentos (D&D):** os três atributos do antecedente; `Segmented contido` "+2 e +1" / "+1 em três"; depois toca nos atributos. Mostra "14 → 16 (+3)".
6. **Atributos: Vampiro.** Cabeçalho com as fichas que faltam pôr: ◆4 ×1, ◆3 ×3, ◆2 ×4, ◆1 ×1 (cada ficha gasta esbate-se). Grelha 3 × 3 de atributos; tocar no 4.º ponto de um atributo põe-no a 4. Se a contagem não bater, o aviso diz qual sobra.
7. **Perícias: modelo (Vampiro).** `Segmented contido` dos três modelos e a mesma régua de fichas (3×1, 2×8, 1×10…) por cima da lista de perícias com pontos.
8. **Perícias: escolher N.** Lista com caixas; contador "2 de 4" no `Rotulo`; as que vêm da origem ou da classe ficam marcadas e trancadas, com "da origem" em meta. Quando chega a N, as outras ficam a 50 % e não se marcam (`accessibilityState.disabled`), e a ajuda diz "Desmarca uma para trocar".
9. **Recursos:** só leitura, calculados (`recursosIniciais`), com a fórmula em `legenda` ("Vigor 3 + 3").
10. **Resumo:** `ArcCard` + nome + escolhas; atributos e perícias na notação do sistema (igual à ficha); `Button primario` "Criar personagem". Erro ao criar: fica no resumo com a frase de erro.

### Médio e largo

- Médio: coluna de 560; o título do passo sobe para o topo (por baixo do progresso), porque o polegar já não manda.
- Largo: duas colunas. Esquerda (fixa, 320): o sistema, a lista de passos com estado (feito, atual, por fazer) que se pode tocar para voltar, e a ajuda do passo. Direita: o conteúdo. "Anterior" e "Seguinte" como `Button` m no fundo da coluna direita.

### Estados

- Sem catálogo ou `assistente: false`: o assistente não abre; vai para `personagens/nova` (formulário manual).
- Rascunho antigo de outro sistema: pergunta "Continuar a personagem de Vampiro?" com Continuar / Começar outra.

### Acessibilidade

- Cada passo anuncia "Passo 3 de 7, Atributos" ao entrar.
- Os ‹ › têm rótulo "Baixar Agilidade" / "Subir Agilidade" e `accessibilityValue`.
- A régua de fichas de Vampiro lê-se como "Falta pôr: um 3, dois 2".

---

## Tokens

Usados: `superficie.{fundo,cartao,campo,marca}`, `texto.{principal,secundario,marca,sobreMarca,sucesso,perigo,aviso}`, `borda.{subtil,marca,foco}`, `fixa.{vermelhoDado,branco,escurecimento}`, `spacing.*`, `radius.{l,pill}`, `duration.{rapida,base}`, `typography.{titulo,nome,corpo,numero,legenda}`.

Novos propostos:

| Token | Valor | Porquê |
|---|---|---|
| `tamanho.ponto` | 10 (ficha), 12 (assistente) | pontos de Vampiro e Humanidade |
| `tamanho.quadrado` | 18 (ficha), 32 (dados no resultado) | Fome, vitalidade e faces de dado |
| `tamanho.linhaCompacta` | 48 | `ListRow` densa das perícias (a normal tem 64) |

Proposta de tipo, não de token: `Recurso.forma` em `lib/sistemas/tipos.ts`.

## Para implementar

- **Componentes novos** em `src/components/`: `Pontos` (valor, máximo, tamanho, ajustável), `Quadrados` (valor, máximo, cor), `CelulaPercentagem` (CoC), `AtributoFicha` (escolhe a notação pelo sistema), `SheetTeste` (opções por modo), `GrauResultado`, `Prontidao`, `ChecklistSessaoZero`, `TabelaReferencia`, `PassoAssistente` (moldura) e `ReguaFichas` (Vampiro).
- **Dependências novas:** nenhuma.
- **Desempenho:** a lista de perícias de Vampiro e de D&D tem 18 a 27 linhas; `FlatList` só se passar de 40. Sem SVG por ponto: `View` com `borderRadius`.

## Decisões que saíram da revisão dos protótipos

- **Ficha:** com 4 ou mais recursos, estes saem do lado do retrato (em 402 de largura, "Força de Vontade" quebrava em duas linhas).
- **Ficha, Ordem:** uma perícia de um atributo a 0 mostra "2d20 ↓" (lança 2 e fica com o pior), não "0d20".
- **Assistente, modelos de perícias de Vampiro:** em vez de `Segmented`, uma lista de `ListRow` + `Radio`, com a distribuição em subtítulo ("três a 3, cinco a 2, sete a 1"). No segmentado, "Pau para toda a obra" quebrava e não se via o que cada modelo dá.
- **Assistente, régua de fichas:** começa com o rótulo "Por pôr". Os círculos cheios são os que faltam pôr; os tracejados, os que já foram postos.
- **Assistente, médio:** o título do passo fica entre o progresso e o conteúdo, alinhado à esquerda.

## Ficheiros

- `design/sistemas/quadro.html`: mostra um protótipo em várias larguras. `?f=s3-ficha.html&w=402,820,1280&q=sistema=vtm5`; `q` aceita um conjunto de parâmetros por moldura, separados por `|`.
- `design/sistemas/s6-campanha.html` (`?papel=jogador`), `s3-ficha.html` (`?sistema=dnd5e|vtm5|coc7|ordem&abrir=teste|resultado`) e `s4-assistente.html` (`?passo=ordem-atributos|dnd-antecedente|dnd-atributos|dnd-aumentos|dnd-pericias|vtm-atributos|vtm-pericias`).
- `design/sistemas/base.css`: componentes que espelham `components/ui`. `tokens.css` é gerado; `gerar-tokens.mjs` gera-o de novo.
- `design/sistemas/capturas/*.png`.

## Limites

- Os protótipos são HTML estático com dados de exemplo, não estão ligados à API.
- As capturas foram feitas com o Brave em headless, dentro de iframes de 402, 820 e 1280. Não testei num telemóvel, nem com VoiceOver, nem no tema claro.
- Não prototipei os passos Identidade, Recursos e Resumo do assistente, nem os estados a carregar e de erro: estão só descritos acima.
