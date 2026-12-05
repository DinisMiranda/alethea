/**
 * Primitivas do Design System 2 (coleção "Primitivas" no Figma).
 * Valores brutos: não se usam diretamente nos ecrãs, só através dos tokens.
 * O número sobe com a quantidade de preto: 100 é o mais claro, 900 o mais escuro.
 */
export const primitives = {
  dourado: {
    100: '#FAF1DC', 200: '#F1DDAF', 300: '#E5C27A', 400: '#D6A445', 500: '#B48037',
    600: '#8F6A22', 700: '#6E5119', 800: '#4E3912', 900: '#31240B',
  },
  azul: {
    100: '#E8ECF8', 200: '#C8D2EE', 300: '#9FB0E0', 400: '#7690D6', 500: '#5B78D0',
    600: '#3A58AE', 700: '#223F8F', 800: '#1A3070', 900: '#12214D',
  },
  neutro: {
    50: '#FFF8E8', 100: '#F5EBD6', 200: '#EBDFC6', 300: '#DDCDAE', 400: '#B7AEA3',
    500: '#8A8177', 600: '#5E564C', 700: '#3D3530', 800: '#2D2723', 900: '#231E1B', 950: '#191514',
  },
  vermelho: { 100: '#F8E3E1', 300: '#E8968C', 500: '#C2433A', 700: '#992525', 900: '#561313' },
  verde: { 100: '#E1F1E3', 300: '#8DCB97', 500: '#3F9A53', 700: '#2A6B38', 900: '#153A1D' },
  laranja: { 100: '#FCEAD9', 300: '#F2B176', 500: '#DD7A2B', 700: '#A3531A', 900: '#57290B' },
} as const;

/** Cores da marca usadas no logótipo (capítulo 03 · Marca). */
export const brand = {
  tinta: '#191514',
  ouro: '#D6A445',
  pergaminho: '#EADBC0',
} as const;
