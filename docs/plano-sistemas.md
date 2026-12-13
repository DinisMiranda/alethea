# Plano: sistemas de RPG completos e campanha pronta a jogar

> Estado (13 dez. 2026): S1, S2, S3, S5 (catálogos) e S6 feitas e em `main`; S4 (assistente) implementada, em revisão.
> Por fazer: ecrã "Sobre" com a atribuição das licenças; marcas de especialização (D&D) e pesquisa nas perícias longas (CoC) na ficha;
> `npm run seed:demo -- --reset` para a ficha da Maren ficar com o bónus de perícia novo (só proficiência).

## Decisões do Dinis

1. **Edições:** D&D 5e 2024 (SRD 5.2, CC-BY-4.0), Pathfinder 2e Remaster (ORC), Ordem Paranormal livro base, Tormenta20 Jogo do Ano, Call of Cthulhu 7e, Vampiro: A Máscara V5.
2. **Conteúdo dos sistemas proprietários** (OP, T20, CoC, Vampiro): só o que a criação precisa (atributos, perícias, origens/classes com os números, guia de início e referências rápidas), **escrito por nós**. Nada de texto copiado dos livros. Poderes, magias e disciplinas acrescentam-se à mão na ficha.
3. **Assistente de criação completo:** Ordem Paranormal, D&D 5e e Vampiro. Os outros (PF2e, T20, CoC, Sistema próprio) ficam com guia, ficha e lançamentos corretos, com criação no formulário manual.

## O que o código tinha (e muda o plano)

- O Dados lançava todos os testes com a regra de OP (`Nd20kh1+bónus`): a Maren (D&D, DES 16) lançava `16d20kh1+7`.
- Os recursos estavam fixos em `pv/pe/san` (Mongoose, zod, `setResource`, GraphQL, app).
- `level` com `default: 5` e o formulário de criação com AGI/FOR/INT/PRE/VIG para todos.
- O sistema guarda-se pelo nome (`'D&D 5e'`); o modelo tinha o default `'ordem-paranormal'`.

## Decisões técnicas

| Decisão | Porquê |
|---|---|
| Catálogo em TS na app: `apps/mobile/src/lib/sistemas/<id>/` (`catalogo`, `regras`, `guia`) | Dados estáticos; funciona offline (RNF06). |
| Ids `dnd5e`, `ordem`, `pf2e`, `coc7`, `vtm5`, `t20`, `proprio`; `sistemaDe(nome)` aceita nomes e aliases; `system` continua a guardar o nome | Não parte fichas nem o seed. |
| O Dados escolhe a regra pelo `system` da ficha (tabela em Python); a app só manda `mode` sem ficha ou em Sistema próprio | O servidor garante a regra. |
| `POST /dice/rolls` com campos opcionais (`mode`, `difficulty`, `advantage`, `bonusDice`, `penaltyDice`, `hunger`); resultado em `detail.resultado = {modo, grau, sucessos?, alvo?}` | Sem endpoints novos; histórico e eventos iguais. |
| `resources` passa a `Map` de `{atual, maximo}`, chave `^[a-z]{2,14}$`, máx. 8; GraphQL ganha `recursos: [{chave, atual, maximo}]` e mantém `resources` | Fome, Vontade, Sorte, PM… |
| O que é de um só sistema vai em `extra` (clã, predador, disciplinas, ocupação…) | Sem campos por sistema no esquema. |
| CoC: `skill.bonus` guarda a percentagem | Evita um campo novo para um sistema. |
| Fase 7 (Ficha) e Fase 9 (assistente OP) do plano Draft3 passam a genéricas (S3 e S4) | Não fazer duas vezes. |
| Sessão zero guardada no servidor: `campaigns.sessao_zero JSONB`, só o mestre edita | Os jogadores veem-na; não se perde. |

## Regras por sistema (confirmar números com os livros; cada `regras.test.ts` cita a página)

| Sistema | Atributos | Teste (modo) | Recursos |
|---|---|---|---|
| D&D 5e | FOR DES CON INT SAB CAR (3–20): conjunto padrão, compra por pontos (27) ou 4d6kh3 | `d20`: 1d20 + ⌊(v−10)/2⌋ + proficiência; vantagem 2d20kh1 / desvantagem 2d20kl1; CD 5–30 | pv |
| Pathfinder 2e | 6 modificadores (−1..+4) por aumentos | `d20` com graus (±10 sobre a CD; 20/1 natural mudam um grau) | pv, heroismo |
| Tormenta20 | 6 modificadores, compra com 10 pontos | `d20`: 1d20 + atributo + perícia | pv, pm |
| Call of Cthulhu 7e | FOR CON DES APA POD 3d6×5; TAM INT EDU (2d6+6)×5; Sorte 3d6×5 | `d100` ≤ valor; difícil ½, extremo ⅕, crítico 01, desastre 100 (96+ se v<50); dados de bónus/penalização | pv, san, pm, sorte |
| Vampiro V5 | 9 atributos 1–5 (4/3/3/3/2/2/2/2/1) | `pool` de d10: 6+ sucesso, pares de 10 = +2; dados de Fome (crítico confuso, falha bestial) | vitalidade, vontade, fome, humanidade |
| Ordem Paranormal | AGI FOR INT PRE VIG (começam em 1, 4 pontos, máx. 3, um pode ir a 0) | `ordem`: Nd20kh1 + bónus; atributo 0 → 2d20kl1 | pv, pe, san |
| Sistema próprio | até 8 atributos e recursos livres | `extra.resolucao`: d20, 2d6, d100 ou pool | livres |

## Fases (ordem: S1 → S2 → S3 → S4 → S6 → S5)

- **S1 · Catálogo (M):** `lib/sistemas/{tipos,index}.ts` (substitui `lib/sistemas.ts`), catálogo de OP, `catalogo.test.ts` sobre todos os catálogos.
- **S2 · Backend (L):** characters com recursos em `Map`, sem `default` de nível; dice com `resolucao.py` (d20, d100, pool, ordem) e `RollIn` com os campos novos; Postman e OpenAPI. Security em paralelo com o reviewer.
- **S3 · Ficha genérica (L):** barras e painéis a partir do catálogo; `ResultadoDado` mostra o grau; "Testar perícia" com vantagem (D&D) e atributo à escolha (Vampiro).
- **S4 · Assistente genérico (L):** `lib/assistente/{rascunho,passos}.ts`, uma rota `personagens/assistente` com o passo no rascunho (voltar não perde nada), passos `identidade | atributos | escolha | pericias | recursos | detalhes | resumo`. Primeiro OP, depois D&D e Vampiro.
- **S6 · Campanha pronta a jogar (L):** `campanhas/[id]` com Sistema (resumo e guia), Sessão zero (checklist), Mesa (personagens e estado), Próxima sessão (agendar e presenças), Regras da casa, Convite, Notas, Referências rápidas. Backend: `sessao_zero`. Security em paralelo.
- **S5 · Catálogos restantes:** D&D 5e e Vampiro com assistente; PF2e, T20, CoC e Sistema próprio com guia, ficha e lançamentos. `docs/LICENCAS-SISTEMAS.md` e atribuição no ecrã "Sobre".

## Fora de âmbito

Listas completas de magias, rituais, disciplinas e equipamento; subir de nível com assistente; suplementos; i18n; tempo real e mesa de combate (continuam a ser as prioridades 1 e 2 do CLAUDE.md).
