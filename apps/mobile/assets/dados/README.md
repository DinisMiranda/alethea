# Atlas dos dados 3D (telemóvel)

Na web, a mesa desenha cada atlas num canvas (`src/components/dados/atlas.ts`). No telemóvel não há canvas 2D, por isso a mesa carrega estes PNG.

- Uma célula por face, pela ordem das faces de `solido()` em `src/lib/dados/solidos.ts`, e uma célula livre com a cor do corpo para os chanfros.
- 128 px por face.
- `escuro-*` e `claro-*` são os dados de osso de cada tema. `fome-d10-normal` é o d10 de Fome do Vampiro, igual nos dois temas.
- As cores são as dos tokens `dado.osso` e `dado.fome` (`packages/tokens/src/colors.ts`).

Se os tokens dos dados, a ordem das faces ou o desenho do atlas mudarem, estes PNG têm de ser gerados outra vez. Gera-se cada um com a função `atlasPNG(tipo, variante, cor)` da mesa do protótipo (`design/dados/mesa3d.js`), aberta no browser. Depois reduz-se a imagem a metade, para 128 px por face.
