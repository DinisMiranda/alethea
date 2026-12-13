# @alethea/tokens

Tokens do **Design System 2** da Alethea, exportados das variáveis e dos estilos de texto do Figma.

| Ficheiro | Origem no Figma |
|---|---|
| `primitives.ts` | Coleção *Primitivas* e cores do logótipo (capítulo 03) |
| `colors.ts` | Coleção *Tokens* (modos Claro e Escuro) e *Fixas* |
| `typography.ts` | Estilos de texto `mobile2/…` |
| `layout.ts` | Medidas do protótipo (capítulo 06) e coleção *Motion* |

Regra: a interface usa **sempre** estes tokens. Se faltar um valor, acrescenta-se primeiro no Figma e depois aqui.

## Acrescentados com o Drafts3 (dez. 2026)

| Token | Valor | Uso |
|---|---|---|
| `fixa.escurecimentoForte` | `#191514D9` (preto a 85%) | Fundo do Menu dos Dados (camada "fixa/preto 85%", 851:5955). Falta como variável no Figma. |
| `typography.navegacao.fontSize` | 12 (era 11) | Rótulos da navbar, iguais a `mobile2/botao`. |
