# @alethea/tokens

Tokens do **Design System 2** da Alethea, exportados das variáveis e dos estilos de texto do Figma.

| Ficheiro | Origem no Figma |
|---|---|
| `primitives.ts` | Coleção *Primitivas* e cores do logótipo (capítulo 03) |
| `colors.ts` | Coleção *Tokens* (modos Claro e Escuro) e *Fixas* |
| `typography.ts` | Estilos de texto `mobile2/…` |
| `layout.ts` | Medidas do protótipo (capítulo 06) e coleção *Motion* |

Regra: a interface usa **sempre** estes tokens. Se faltar um valor, acrescenta-se primeiro no Figma e depois aqui.
