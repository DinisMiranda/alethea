/**
 * Espaço, raios e motion.
 * Os valores do telemóvel foram medidos no protótipo (DS2 · 06): margem lateral de 27,
 * largura útil de 348, raios de 12, 15, 22 e 24 e pílula, alvos de toque a partir de 44.
 * A coleção "Medidas" do Figma está na escala de 1080 px (DS1) e serve de referência.
 */
export const spacing = {
  xxs: 4,
  xs: 8,
  s: 12,
  m: 16,
  l: 24,
  xl: 32,
  xxl: 48,
  margemLateral: 27,
} as const;

export const radius = {
  s: 12,
  m: 15,
  l: 22,
  xl: 24,
  pill: 999,
} as const;

export const touchTarget = 44;
export const contentWidth = 348;

/** Durações em ms (coleção "Motion" do Figma). */
export const duration = {
  instantanea: 100,
  rapida: 150,
  base: 250,
  media: 300,
  lenta: 400,
  dado: 800,
} as const;
