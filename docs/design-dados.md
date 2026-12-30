# Dados: mesa 3D (design e especificação)

Protótipo: `design/dados/dados.html` (abre com um servidor estático na raiz do repositório, por exemplo `python3 -m http.server 8765` e `http://127.0.0.1:8765/design/dados/dados.html`). Quadro com as três larguras: `design/dados/quadro.html`. Capturas em `design/dados/capturas/`.

## 1. Para quem e quando

Jogadores e mestres a meio de uma sessão, à mesa ou em chamada, com o telemóvel na mão ou o portátil ao lado da ficha. Querem lançar depressa, ver o número sem dúvidas e sentir o gesto de atirar dados. Há pressa (é a vez deles) e há ritual (o lançamento é um momento da mesa). O ecrã serve as duas coisas: um toque chega para lançar, e quem quiser pode agarrar e atirar.

## 2. Referências e o que se tirou de cada uma

| Referência | O que se tirou |
|---|---|
| [Owlbear Rodeo 2.0, dice deep dive](https://blog.owlbear.rodeo/owlbear-rodeo-2-0-dice-deep-dive/) | A bandeja como objeto físico (paredes de madeira, fundo de couro); a física manda no movimento e as paredes fazem parte do lançamento. |
| [Owlbear Rodeo, "Are the dice fair?"](https://blog.owlbear.rodeo/are-owlbear-rodeos-dice-fair/) | A justiça do resultado não pode depender da física: aqui o resultado vem do servidor e a física só o encena. |
| [D&D Beyond, game log e dados 3D](https://www.dndbeyond.com/changelog/937-share-your-dice-rolls-digital-dice-open-beta) | Total grande com o detalhe por baixo; histórico como registo de jogo. Das queixas dos utilizadores: os dados 3D têm de poder ser desligados e não podem bloquear a página (desenho a pedido, limite de dados). |
| [Dice So Nice (Foundry VTT)](https://gitlab.com/riccisi/foundryvtt-dice-so-nice) | Dados diferentes por tipo de teste (aqui: os dados de Fome a vermelho) e dados descartados visíveis mas apagados. |
| [Baldur's Gate 3, dice rolls](https://bg3.wiki/wiki/Dice_roll) | Num teste, a dificuldade fica ao lado do número e o grau é a primeira coisa que se lê. |
| [three-polydice (three.js)](https://discourse.threejs.org/t/another-3d-dice-roller-https-manthrax-github-io-three-polydice-polydice-html/95683) | Prova de que sólidos procedimentais com física leve correm bem no browser. |
| Bandejas de dados reais (couro com moldura) e a mesa de craps | A mesa dividida em duas zonas: a "placa" onde se lê o resultado e o feltro onde os dados caem; a borda do jogador é o lado de baixo. |
| Rubricação em manuscritos ([Rubric](https://en.wikipedia.org/wiki/Rubric)) | Uma só cor de destaque fora do dourado: o vermelho, reservado à Fome. Numerais góticos como os de um códice. |

## 3. Direções consideradas

1. **Mesa de couro (escolhida).** Feltro escuro com textura, moldura de fio e losangos dourados (o mesmo losango do `.divisor` da app), estrela de quatro pontas muito apagada no centro. Dados de osso com numerais Grenze Gotisch em tinta e um friso dourado gravado em cada face; dados de Fome vermelhos. Luz quente de um só lado, sombras suaves. Movimento: só a física e uma entrada curta do resultado (250 ms). Âncora: Owlbear Rodeo e bandejas de couro reais.
2. **Página iluminada.** A mesa como página de pergaminho, dados a tinta, resultado escrito como nota de margem. Bonita mas luta contra o tema escuro por omissão; ficou como o tema claro desta mesma direção (dados de tinta sobre pergaminho, ver `dados-1280-tema-claro.png`).
3. **Altar de pedra.** Laje escura, dados dourados metálicos. Mais "épico", mas os dados dourados confundem-se com a interface dourada e o metal pede reflexos caros no telemóvel.

Recomendo e segui a 1.

## 4. Ecrã

Uma ideia por ecrã: a mesa. Tudo o resto está à volta dela.

| | Telemóvel (< 600) | iPad (600–1023) | PC (≥ 1024) |
|---|---|---|---|
| Navegação | Barra em baixo (existente) | Rail de 96 (existente) | Rail de 96 |
| Mesa | `max(380, 100svh − 424)` de altura | 560 | Ocupa a altura que sobra |
| Compor | Por baixo da mesa | Por baixo da mesa | Por baixo da mesa |
| Registo (histórico e fórmulas) | Folha que sobe pelo botão de relógio no cabeçalho | Por baixo de tudo | Coluna à direita, 360 |

### Partes

- **Placa** (topo da mesa, `--mesa-placa`): mostra, por esta ordem de estados:
  - vazia: "Escolhe os dados em baixo…";
  - na mão: rótulo "Na mão" e a expressão em Grenze 30 ("2d6 + 1d8 + 3") com a dica;
  - a agarrar, a lançar, a rolar: a mesma expressão com a dica a mudar;
  - resultado: total em `numero/l` (96, dourado), à direita o grau (`titulo/xs` no tom do grau) com a CD ou o alvo, o rótulo e a expressão, e um quadrado por dado (`.dd`: Fome a vermelho, descartados riscados e tracejados, 10 de Vampiro com contorno dourado, constantes em texto);
  - erro: "Não foi lançado" a `perigo`, o motivo e "Tentar outra vez".
- **Faixa de contexto** (só quando o teste vem da ficha): "Teste da ficha · Lucien · Atuação, Fome 2" e ×. Com contexto, a prateleira, o modificador e o campo ficam bloqueados (a ficha manda).
- **Feltro**: a área com física. Tocar lança; agarrar e soltar atira (secção 5).
- **Prateleira**: d4, d6, d8, d10, d12, d20, d100, com silhuetas SVG próprias (traço 1,5 sobre 28) e um contador dourado. Tocar junta um dado; toque longo (500 ms) ou botão direito tira um.
- **Expressão + modificador**: o campo é a fonte de verdade. A prateleira e o passo − / + só editam o texto; os dados da mão são lidos da expressão. Assim "expressão livre" e "bandeja" são a mesma coisa, e `2d20kh1+5` também mostra dois d20 na mão.
- **Ações**: Guardar como fórmula (marcador), Tirar os dados (×) e Lançar.
- **Registo**: separadores Histórico e Fórmulas (`Segmented`). Histórico: total em Grenze 36, rótulo ou expressão, detalhe, hora; tocar põe a expressão na mão. Fórmulas: nome em `nome/s` e uma `Chip` por versão ("Normal 2d8+2"); tocar põe na mão.

### Regras de comportamento

- Os dados do lançamento anterior ficam no feltro e **são a mão**: agarrá-los outra vez repete o lançamento (como na mesa real). Juntar ou tirar um dado volta ao estado "na mão".
- Agarrar já é lançar: o pedido ao servidor sai no `pointerdown`, para o resultado estar pronto quando o dedo larga. Soltar em qualquer sítio lança (não há "cancelar" depois de agarrar, para não haver lançamentos registados que ninguém viu).
- No PC: `Enter` lança (no campo ou com a mesa focada), `Esc` limpa.

## 5. Gestos e física

- **Toque** (< 10 px e < 300 ms) ou botão Lançar: os dados saem da borda de baixo para o centro (velocidade 19–27 un/s, ±5 de desvio).
- **Arrastar**: os dados juntam-se debaixo do dedo a 3,2 unidades de altura e rodam devagar. Ao soltar, a velocidade é a dos últimos 90 ms do gesto, convertida de px/s para unidades da mesa (× 0,75), limitada a 60 un/s; abaixo de 5 un/s cai quase a direito.
- **À espera do servidor** depois de largar: os dados ficam no ar a abanar (só enquanto o pedido não volta; é o único movimento "de espera").
- **Câmara** de cima (fov 30, altura 16) com o lado do jogador em baixo: um dado ocupa cerca de um quarto da altura da mesa. As paredes acompanham o tamanho do feltro (ResizeObserver) e ficam 1,1 unidades para dentro da borda visível, para a perspetiva não pôr dados fora do feltro.
- **Ao abrir** o ecrã já há um d20 na mão, para se poder lançar logo.
- Unidades: um dado tem ~2 unidades; gravidade 48; restituição 0,32 no chão, 0,55 nas paredes, 0,4 entre dados.

## 6. Como o resultado do servidor fica nas faces

1. `POST /api/dice/rolls` → `total` e `detail.terms[].rolls` (e `kept`, `resultado.fome`, `resultado.modo`).
2. `dadosDoRoll(roll)` converte em dados 3D: cada valor de `rolls` é um dado; os que não estão em `kept` ficam `descartado`; termos `… fome` são vermelhos; cada d100 são dois d10 (dezenas `00–90`, unidades `0–9`); no modo `d100` do Call of Cthulhu há um d10 de unidades e um de dezenas por cada valor (bónus e penalização). d2 e d3 ficam só no texto.
3. **Pré-simulação**: o lançamento inteiro corre de uma vez em cannon-es (passo fixo de 1/60, até 6 s ou até todos dormirem), gravando posição e rotação de cada dado por fotograma. Se um dado ficar encostado (face de cima com cos < 0,985), repete-se com outra semente (até 6 vezes). Custa poucos milissegundos para 10 dados.
4. Para cada dado vê-se que face ficou para cima (no d4, que vértice) e calcula-se a **rotação de simetria do sólido** que leva a face com o valor do servidor para essa face: constrói-se um referencial (normal, direção para um vértice) na face pedida e em cada vértice da face caída, e aceita-se a rotação que leva todos os vértices do sólido a vértices do sólido.
5. A malha desenha `rotação_física × simetria` desde o primeiro fotograma. Como a simetria deixa o sólido igual a si próprio, a forma visível coincide sempre com o corpo físico; só a numeração "rodou". Os opostos continuam a somar N+1, porque não se troca nenhuma etiqueta.
6. Verificação no protótipo: `mesa.leituras()` lê a face de cima de cada dado. Em 8 lançamentos seguidos de 2d6+1d8+1d20+1d4+1d10+1d12+1d100 (72 dados) e nos três cenários da ficha, 0 faces diferentes do servidor.

Alternativa (não implementada) se for preciso começar a animação antes da resposta: aplicar a simetria aos poucos (slerp de 250 ms) enquanto a velocidade angular é alta. Com o pedido no `pointerdown` não foi preciso.

## 7. Estados

| Estado | Mesa | Placa | Leitor de ecrã |
|---|---|---|---|
| vazio | feltro e estrela | convite a escolher dados | — |
| na mão | dados pousados na borda de baixo | expressão + dica | contador nos botões da prateleira ("Juntar um d6, 2 na mão") |
| agarrado | dados debaixo do dedo | "Solta para atirar…" | — |
| a lançar | dados a abanar no ar | "A lançar…" | — |
| a rolar | física | "A rolar…" | — |
| resultado | dados parados; descartados escurecem (300 ms) | total, grau, detalhe | `aria-live` assertivo: "Saiu 31. 3d6 [6, 3, 3] · 1d20 [17] · +2." |
| erro de expressão | dados na mão | — | erro no campo (`aria-invalid`, `aria-describedby`) |
| sem rede / erro do servidor | dados voltam à borda (250 ms) | "Não foi lançado" + "Tentar outra vez" | anunciado |
| reduzir movimento | sem física: os dados aparecem logo pousados em fila com o valor para cima | resultado logo | igual |
| sem WebGL | silhuetas 2D com o valor (`.plano2d`) | igual | igual |

Sem ligação, o lançamento faz-se no aparelho e a placa e o registo dizem "Lançado sem ligação: só tu vês." Nunca é enviado para o servidor nem conta para a mesa. Se o pedido passar do tempo limite, não há resultado local: o servidor pode já ter lançado.

## 8. Acessibilidade

- Reduzir movimento: `prefers-reduced-motion` na web e `AccessibilityInfo.isReduceMotionEnabled` + a preferência `acessibilidade.reduzirAnimacoes` (já chegam ao `useTheme().reduzirMovimento`).
- O feltro é um botão (`role="button"`, Enter/Espaço lançam); tudo o que se faz com gestos tem alternativa com botões (Lançar, prateleira, passo, campo).
- Toque longo para tirar um dado tem alternativa: editar a expressão ou ×.
- Alvos de 44 ou mais (prateleira 64 de altura, passo 44 × 50, botões de 50).
- Contraste: dourado `#B48037` sobre `#191514` passa AA para texto grande (total e títulos); o texto pequeno usa `texto.principal`/`texto.secundario`. Fome: branco sobre `vermelhoDado`.
- `vibrarDados` (preferência existente): `expo-haptics` leve no primeiro impacto e no fim (nativo).

## 9. Desempenho

- **Desenhar a pedido**: o ciclo `requestAnimationFrame` só corre durante gestos, física e transições. Parado, a GPU não trabalha.
- **Limite em simultâneo**: 12 dados no telemóvel, 20 no PC. Acima disso a mesa mostra os primeiros e a placa diz "+N dados só no resultado" (o servidor aceita até 100).
- Física em pré-simulação síncrona (um bloco de ~5–20 ms no lançamento, nada por fotograma). No nativo pode ir para um worklet/`InteractionManager.runAfterInteractions`.
- Um atlas por tipo/variante/cor (256 px por face; d20 = 1280 × 1024). No telemóvel usar 128 px por face.
- Sombras: um só `DirectionalLight`, mapa 1024 no telemóvel e 2048 no PC, `PCFShadowMap` (o `PCFSoftShadowMap` saiu do three 0.187).
- `pixelRatio` no máximo 2. Material: `MeshPhysicalMaterial` com clearcoat no PC; `MeshStandardMaterial` (roughness 0,4) no telemóvel.

## 10. Implementação

### O que ficou na app (dez. 2026)

- Sem React Three Fiber: o motor é imperativo (`src/components/dados/motor.ts`) e recebe um `WebGLRenderer` já criado. Na web desenha num canvas (`MesaGL.tsx`); no telemóvel desenha com o `expo-gl` (`MesaGL.native.tsx`), com os atlas em PNG de `assets/dados/`.
- Lógica pura com testes em `src/lib/dados/`: `expressao`, `mao`, `solidos` e `simular`.
- O menu rápido e os lançamentos da ficha caem nesta mesa (`useMesa().testarNaMesa` e `lancarExpressao`). O antigo `ResultadoDado` saiu.
- d2 e d3 não têm sólido: uma mão só com eles lança-se sem 3D e o resultado aparece só na placa.

### Dependências (verificadas no npm, dez. 2026)

| Pacote | Versão | Peso aproximado no bundle | Expo |
|---|---|---|---|
| `three` | 0.187.0 | ~170 kB gzip (só o core usado) | sim |
| `cannon-es` | 0.20.0 | ~35 kB gzip, JS puro (corre em Hermes) | sim |
| `@react-three/fiber` | 9.8.2 | ~45 kB gzip; peers React ≥19 <19.4, RN ≥0.78, expo-gl ≥11 | sim, `@react-three/fiber/native` |
| `expo-gl` | ~58.0.4 | módulo nativo do SDK 58 | sim (precisa de dev build/Expo Go com GL) |
| `expo-asset`, `expo-file-system` | do SDK 58 | peers do R3F nativo | sim |
| `expo-haptics` | do SDK 58 | opcional (vibrar) | sim |

R3F + three + cannon-es é viável e é o mesmo código na web e no nativo. Não usar `@3d-dice/dice-box` nem `dice-so-nice`: dependem do DOM, de Web Workers e de OffscreenCanvas, que não existem no React Native. Não usar `@react-three/drei` (pesado e muito dele é só web). `RoomEnvironment` (iluminação ambiente) vem de `three/examples/jsm` e funciona nos dois.

### Diferenças no nativo

- `document.fonts` e `<canvas>` 2D não existem: **os atlas são PNG gerados no build**. O protótipo já os gera (`mesa.atlasPNG('d20','normal','osso')`, exemplos em `capturas/atlas-*.png`); um `scripts/gerar-atlas-dados.mjs` com `@napi-rs/canvas` faz o mesmo com a Grenze do projeto. Carregar com `useTexture`/`expo-asset`.
- O feltro desenha-se em 3D (plano com textura) em vez de CSS por trás de um canvas transparente: a transparência do `GLView` não é fiável em Android.
- Gestos: `react-native-gesture-handler` (`Gesture.Pan` com `velocityX/Y`, `Gesture.Tap`) por cima do `Canvas`.

### Componentes

| Novo | Onde | Faz |
|---|---|---|
| `lib/dados3d/solidos.ts` | puro (testável com vitest) | vértices, faces, valores, `simetria()`, `topo()`, `valorDaFace()` — sai tal e qual de `mesa3d.js` |
| `lib/dados3d/resultado.ts` | puro | `dadosDoRoll(roll)`, `planoDaMao(expr, contexto)`, `ler()/escrever()` da expressão |
| `lib/dados3d/simular.ts` | puro | pré-simulação cannon-es → fotogramas |
| `components/dados/MesaDados.tsx` | R3F | canvas, luzes, dados, gestos, estados; props `plano`, `pedir(): Promise<Roll>`, `aoAssentar`, `aoErro` |
| `components/dados/Placa.tsx` | RN | as variantes da placa; reaproveita `detalhe()` e `textoGrau()` de `ResultadoDado`/`lib/ficha` |
| `components/dados/Prateleira.tsx` + `GlifoDado.tsx` | RN + react-native-svg | botões com as silhuetas (os paths estão no `<symbol>` de `dados.html`) |
| `components/dados/Mesa2D.tsx` | RN | fallback sem GL e sem movimento |
| `components/dados/Registo.tsx` | RN | `Segmented` + histórico (`useRolls`) + fórmulas (`GET /api/dice/formulas`, novo hook) |

Reaproveitar: `Screen`, `Header`, `Segmented`, `Chip`, `Button`, `IconButton`, `TextField`, `Sheet` (guardar fórmula; e o registo no telemóvel), `useLayout()` para as três classes. O `MenuDados` (toque longo no Início) e o "Testar perícia" da ficha devem abrir a **mesma** `MesaDados` com contexto, em vez do `ResultadoDado` em folha.

Testes a escrever primeiro (lógica): para cada sólido, para cada face caída e cada valor pedido, `topo(q·simetria(pedido, caída)) === pedido`; `dadosDoRoll` com `kh`, Fome e d100 com bónus; `ler/escrever` ida e volta.

### Tokens propostos (para `packages/tokens`)

Todos apontam para cores que já existem; entram como semânticos em `colors.ts`:

| Token | Escuro | Claro |
|---|---|---|
| `mesa.feltro` | `superficie.cartao` (#231E1B) | `superficie.campo` (#EBDFC6) |
| `mesa.placa` | `superficie.fundo` (#191514) | `superficie.cartao` (#F5EBD6) |
| `mesa.orla` | `borda.subtil` | `borda.subtil` |
| `dado.osso.corpo` / `tinta` / `friso` | `fixa.branco` / `fixa.preto` / `fixa.dourado` | `fixa.preto` / `fixa.branco` / `fixa.dourado` |
| `dado.fome.corpo` / `tinta` / `friso` | `fixa.vermelhoDado` / `fixa.branco` / `fixa.preto` | iguais |
| `mesa.luz` / `mesa.sombra` | `fixa.branco` / `fixa.preto` | iguais |

Motion: usar `duration.base` (250) para a entrada da placa e o regresso à mão e `duration.media` (300) para escurecer descartados; a física tem o seu tempo (~1,2–2 s).

## 11. Decisões em aberto (Dinis)

1. **Sem rede**: implementado como em `design-sistemas.md` (lança no aparelho, só quem lança vê, não se sincroniza). Confirmado pelo Dinis a 30/12/2026 (PR 2).
2. **Lançamentos dos outros** (tempo real na Mesa, prioridade 1): mostrar os dados dos outros jogadores a cair na minha mesa (como o D&D Beyond) ou só no registo? Proponho só no registo por omissão, com interruptor.
3. **d10 normal com "10" ou "0"** na face. O protótipo usa 1–10 (mais claro para quem começa; os dados reais usam 0).
4. **Som** de dados a bater (não incluído). Precisava de `expo-audio` e de amostras com licença livre.
5. **Coleções de dados** (cores e materiais à escolha nas definições): fora do âmbito; a estrutura de atlas por cor já o permite.
