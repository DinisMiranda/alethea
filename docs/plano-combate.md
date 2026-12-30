# Plano: mesa de combate em tempo real e Vista TV

> Estado: **aprovado pelo Dinis a 30/12/2026** (PR 3). **Feito: passos 1 a 5** (serviço, API REST, WebSocket com latência p95 de 39 ms, a app do mestre e dos jogadores, e a Vista TV). Cobre RF16, RF17, RF19 e RNF04 (latência < 1 s).
> A parte A está atribuída ao Dinis no `CLAUDE.md`.

## O que se constrói

O mestre abre um combate numa campanha, junta combatentes, lança a iniciativa e passa os turnos. Dano, cura e condições aparecem logo em todos os aparelhos da mesa e na TV.

## Decisões técnicas

| Decisão | Porquê |
|---|---|
| Serviço novo `realtime` (Node, Express e `ws`), com PostgreSQL próprio | O combate tem estado, escrita frequente e ligações abertas; separado, uma falha nele não afeta campanhas nem fichas. |
| **Escrever por REST, receber por WebSocket** | As permissões, a validação e o Postman ficam como nos outros serviços. O WebSocket só envia o estado, não aceita comandos. |
| O servidor envia sempre o **combate inteiro** com um número de `versao` | Um combate tem poucos KB. Quem perde uma mensagem recupera com a seguinte ou com um `GET`, sem reconstruir diferenças. |
| Réplicas ligadas por RabbitMQ: `combate.atualizado`, cada réplica com uma fila exclusiva | Com 2 réplicas no Swarm, dois jogadores podem estar ligados a réplicas diferentes. |
| Cada escrita leva a `versao` lida; se já mudou, responde `409` | O mestre com dois aparelhos não apaga uma alteração sem ver. |
| O WebSocket autentica-se com a primeira mensagem (`{token}`), não no URL | O gateway regista os URLs nos logs. |
| Os PV das personagens continuam no serviço Personagens | Uma só fonte de verdade. O `realtime` chama-o quando o dano é numa ficha; os inimigos vivem só no combate. |

## Dados

- `combates`: `id`, `campaign_id`, `estado` (`preparar`, `ativo`, `terminado`), `ronda`, `turno`, `versao`, datas. Um combate não terminado por campanha.
- `combatentes`: `id`, `combate_id`, `character_id` (nulo num inimigo), `nome`, `iniciativa`, `ordem`, `pv_atual`, `pv_maximo`, `condicoes` (JSONB), `visivel`. Também `owner_id` (dono da ficha) e `recurso` (`pv` ou, no Vampiro, `vitalidade`).

## API

| Método e rota | Quem | Para quê |
|---|---|---|
| `POST /api/combates` · `GET /api/combates?campaignId=` | mestre · membros | Criar · ver o que está aberto |
| `POST /api/combates/:id/combatentes`, `DELETE …/:cid` | mestre | Juntar, tirar |
| `PATCH /api/combates/:id/combatentes/:cid` | mestre; o jogador só no seu e só os PV | Mudar PV e condições |
| `POST /api/combates/:id/iniciativa` | mestre | Lançar para todos ou escrever valores |
| `POST /api/combates/:id/turno` | mestre | Passar ou recuar o turno |
| `POST /api/combates/:id/terminar` | mestre | Fechar |
| `POST /api/combates/tvs` · `GET …/tvs/estado` | a TV, sem sessão | Pedir um código · saber se já foi aprovada |
| `POST …/tvs/ligar` · `GET`, `PATCH`, `DELETE …/tvs` | mestre | Aprovar a TV · ver, mudar o que mostra, desligar |
| `WS /api/combates/ws` | membros e TV | Receber o estado |

Os jogadores não recebem os PV exatos dos inimigos nem os combatentes escondidos: o servidor filtra por papel antes de enviar. Dos inimigos recebem um estado aproximado: `ileso`, `ferido`, `critico` (até um quarto dos PV) ou `caido`.

## Passos

1. **Serviço e API REST**, com testes de permissões, ordem de iniciativa e versões; compose, stack, gateway, OpenAPI e Postman.
2. **WebSocket** com autenticação, religação e várias réplicas. Medir a latência com um script (meta: p95 < 1 s).
3. **App, mestre:** preparar o combate, passar o turno, aplicar dano e condições.
4. **App, jogadores:** ordem, de quem é a vez e a própria ficha. Aviso "É a tua vez".
5. **Vista TV** (Expo web, `/tv`, T1 a T5): mostra um código, o mestre aprova-o na app e a TV recebe um token só de leitura para essa campanha.

Do Figma ficaram de fora, por não haver dados para eles: o mapa do T3 (no lugar dele está quem joga, em grande), o T5 (XP e momentos da sessão; no fim do combate a TV volta ao ecrã de espera) e a leitura do código por QR.

Cada passo é um PR. A app só depende do passo 2 para ser em tempo real: até lá usa o `GET`.

## Riscos

- **`main` estável para a defesa de SIC (12 e 13/01).** O serviço é aditivo, mas mexe no gateway e no `stack.yml`. Proposta: congelar o backend a 10/01.
- **Nginx fecha ligações paradas aos 15 s** (`proxy_read_timeout`). A rota do WebSocket precisa de um limite próprio e de um *ping* a cada 25 s.
- **Memória no Swarm:** mais 2 réplicas de 256 MB no portátil da demonstração.
- **Pouco tempo.** Se faltar, corta-se por esta ordem: código da TV (fica um link), condições, recuar o turno.

## Decisões aprovadas

1. Serviço novo `realtime`, separado do Campanhas.
2. O mestre e os jogadores podem mexer nos PV durante o combate; cada jogador só nos seus.
3. Condições com nome livre e sugestões do sistema.
