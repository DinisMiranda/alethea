/**
 * Estilos de texto do telemóvel (estilos "mobile2/…" do Figma, frame 402 × 874, pt = px).
 * Grenze Gotisch: títulos, nomes e números grandes. Afacad Flux: todo o resto.
 * Os nomes de fonte correspondem aos ficheiros carregados pela app (expo-font).
 */
export const fonts = {
  gotica: 'GrenzeGotisch_400Regular',
  goticaSemiBold: 'GrenzeGotisch_600SemiBold',
  texto: 'AfacadFlux_400Regular',
  textoMedium: 'AfacadFlux_500Medium',
  textoSemiBold: 'AfacadFlux_600SemiBold',
  textoBold: 'AfacadFlux_700Bold',
  textoLight: 'AfacadFlux_300Light',
  logotipo: 'CinzelDecorative_700Bold',
} as const;

export type TextStyleToken = {
  fontFamily: string;
  fontSize: number;
  lineHeight?: number;
  fontStyle?: 'normal' | 'italic';
  letterSpacing?: number;
  textTransform?: 'uppercase' | 'none';
};

export const typography = {
  display: {
    dice: { fontFamily: fonts.textoBold, fontSize: 60 },
    l: { fontFamily: fonts.textoBold, fontSize: 60 },
    m: { fontFamily: fonts.gotica, fontSize: 48, lineHeight: 50 },
  },
  titulo: {
    xl: { fontFamily: fonts.textoSemiBold, fontSize: 42 },
    l: { fontFamily: fonts.gotica, fontSize: 36 },
    m: { fontFamily: fonts.gotica, fontSize: 30, lineHeight: 34 },
    s: { fontFamily: fonts.textoBold, fontSize: 24 },
    xs: { fontFamily: fonts.textoBold, fontSize: 20 },
  },
  corpo: {
    l: { fontFamily: fonts.textoMedium, fontSize: 20 },
    m: { fontFamily: fonts.texto, fontSize: 18 },
    s: { fontFamily: fonts.texto, fontSize: 14 },
    xs: { fontFamily: fonts.texto, fontSize: 12 },
  },
  /** Números grandes: resultado do dado e valor de um recurso. */
  numero: {
    l: { fontFamily: fonts.gotica, fontSize: 96, lineHeight: 104 },
    m: { fontFamily: fonts.gotica, fontSize: 56 },
  },
  /** Nomes em gótico semibold: nome no perfil, título de nota, título de cartão da ficha. */
  nome: {
    l: { fontFamily: fonts.goticaSemiBold, fontSize: 40 },
    m: { fontFamily: fonts.goticaSemiBold, fontSize: 26 },
    s: { fontFamily: fonts.goticaSemiBold, fontSize: 22 },
  },
  legenda: { fontFamily: fonts.textoLight, fontSize: 12, fontStyle: 'italic' },
  rotulo: { fontFamily: fonts.textoBold, fontSize: 14, letterSpacing: 1.4, textTransform: 'uppercase' },
  botao: { fontFamily: fonts.textoBold, fontSize: 12 },
  navegacao: { fontFamily: fonts.textoBold, fontSize: 12 },
  campo: { fontFamily: fonts.texto, fontSize: 16 },
} satisfies Record<string, TextStyleToken | Record<string, TextStyleToken>>;
