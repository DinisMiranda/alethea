# Licenças dos sistemas de RPG

A Alethea traz um catálogo por sistema em `apps/mobile/src/lib/sistemas/`. O que guardamos depende da licença.

| Sistema | Edição | Licença | O que a app guarda |
|---|---|---|---|
| D&D 5e | 2024 (SRD 5.2) | CC-BY-4.0 (SRD) | Regras base do SRD, com atribuição. Antecedentes fora do SRD: só nomes, números e resumos nossos. |
| Pathfinder 2e | Remaster (Player Core) | ORC | Nomes, números e resumos nossos. |
| Ordem Paranormal | Livro base | Proprietária | Nomes, números e resumos nossos. Sem textos de rituais. |
| Vampiro: A Máscara | 5.ª edição | Proprietária (Paradox) | Nomes, números e resumos nossos. Só os nomes das disciplinas, sem os poderes. |
| Call of Cthulhu | 7.ª edição | Proprietária (Chaosium) | Nomes, percentagens base e resumos nossos. |
| Tormenta20 | Jogo do Ano | Proprietária (Jambô) | Nomes, números e resumos nossos. |
| Sistema próprio | — | Da mesa | Nada de terceiros. |

Regras que seguimos:

- Nunca copiar texto dos livros. As descrições são escritas por nós, curtas, e servem para escolher, não para substituir o livro.
- Nada de listas de magias, rituais ou poderes de sistemas proprietários.
- A atribuição de cada licença está em `licenca.texto` do catálogo e aparece no guia do sistema na app.
- Os números (PV, tabelas, distribuições) devem ser confirmados com os livros; os testes em `regras.test.ts` fixam os valores que usamos.

Atribuição do SRD 5.2: *This work includes material from the System Reference Document 5.2 ("SRD 5.2") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License.*
