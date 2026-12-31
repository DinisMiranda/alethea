import { primitives as p } from './primitives';

/**
 * Tokens de cor (coleção "Tokens" no Figma, modos Claro e Escuro).
 * O nome diz onde se usa, não que cor é.
 */
export type ColorTokens = {
  superficie: { fundo: string; cartao: string; campo: string; marca: string; destaque: string; perigo: string; sucesso: string; aviso: string };
  texto: { principal: string; secundario: string; marca: string; sobreMarca: string; sobreDestaque: string; perigo: string; sucesso: string; aviso: string };
  borda: { subtil: string; marca: string; foco: string };
  icone: { principal: string; secundario: string; marca: string; sobreMarca: string; sobreDestaque: string };
  botao: {
    primario: { fundo: string; texto: string; pressionado: string };
    secundario: { contorno: string; texto: string };
    perigo: { fundo: string; texto: string; pressionado: string };
  };
  estado: { desativado: { fundo: string; texto: string } };
  fixa: { branco: string; preto: string; dourado: string; vermelhoDado: string; escurecimento: string; escurecimentoForte: string };
  /** Mesa de dados 3D (ecrã Dados): feltro, placa do resultado, moldura, luz e sombra. */
  mesa: { feltro: string; placa: string; orla: string; luz: string; sombra: string };
  /** Dados 3D: osso (normais) e Fome (Vampiro). */
  dado: { osso: CorDado; fome: CorDado };
};
export type CorDado = { corpo: string; tinta: string; friso: string };

const dadoFome: CorDado = { corpo: p.vermelho[700], tinta: p.neutro[50], friso: p.neutro[950] };

const fixa = {
  branco: p.neutro[50],
  preto: p.neutro[950],
  dourado: p.dourado[500],
  vermelhoDado: p.vermelho[700],
  escurecimento: '#19151499',
  /** Preto a 85%: fundo do Menu dos Dados (Drafts3, 851:5955). */
  escurecimentoForte: '#191514D9',
};

export const escuro: ColorTokens = {
  superficie: {
    fundo: p.neutro[950], cartao: p.neutro[900], campo: p.neutro[800], marca: p.dourado[500],
    destaque: p.azul[500], perigo: p.vermelho[900], sucesso: p.verde[900], aviso: p.laranja[900],
  },
  texto: {
    principal: p.neutro[50], secundario: p.neutro[400], marca: p.dourado[500], sobreMarca: p.neutro[950],
    sobreDestaque: p.neutro[950], perigo: p.vermelho[300], sucesso: p.verde[300], aviso: p.laranja[300],
  },
  borda: { subtil: p.neutro[700], marca: p.dourado[500], foco: p.azul[400] },
  icone: { principal: p.neutro[50], secundario: p.neutro[400], marca: p.dourado[500], sobreMarca: p.neutro[950], sobreDestaque: p.neutro[950] },
  botao: {
    primario: { fundo: p.dourado[500], texto: p.neutro[950], pressionado: p.dourado[400] },
    secundario: { contorno: p.dourado[500], texto: p.dourado[500] },
    perigo: { fundo: p.vermelho[500], texto: p.neutro[50], pressionado: p.vermelho[700] },
  },
  estado: { desativado: { fundo: p.neutro[800], texto: p.neutro[500] } },
  fixa,
  mesa: { feltro: p.neutro[900], placa: p.neutro[950], orla: p.neutro[700], luz: p.neutro[50], sombra: p.neutro[950] },
  dado: { osso: { corpo: p.neutro[50], tinta: p.neutro[950], friso: p.dourado[500] }, fome: dadoFome },
};

export const claro: ColorTokens = {
  superficie: {
    fundo: p.neutro[50], cartao: p.neutro[100], campo: p.neutro[200], marca: p.dourado[600],
    destaque: p.azul[700], perigo: p.vermelho[100], sucesso: p.verde[100], aviso: p.laranja[100],
  },
  texto: {
    principal: p.neutro[950], secundario: p.neutro[600], marca: p.dourado[600], sobreMarca: p.neutro[50],
    sobreDestaque: p.neutro[50], perigo: p.vermelho[700], sucesso: p.verde[700], aviso: p.laranja[700],
  },
  borda: { subtil: p.neutro[300], marca: p.dourado[600], foco: p.azul[700] },
  icone: { principal: p.neutro[950], secundario: p.neutro[600], marca: p.dourado[600], sobreMarca: p.neutro[50], sobreDestaque: p.neutro[50] },
  botao: {
    primario: { fundo: p.dourado[600], texto: p.neutro[50], pressionado: p.dourado[700] },
    secundario: { contorno: p.dourado[600], texto: p.dourado[600] },
    perigo: { fundo: p.vermelho[700], texto: p.neutro[50], pressionado: p.vermelho[900] },
  },
  estado: { desativado: { fundo: p.neutro[200], texto: p.neutro[500] } },
  fixa,
  mesa: { feltro: p.neutro[200], placa: p.neutro[100], orla: p.neutro[300], luz: p.neutro[50], sombra: p.neutro[950] },
  dado: { osso: { corpo: p.neutro[950], tinta: p.neutro[50], friso: p.dourado[500] }, fome: dadoFome },
};

/**
 * Alto contraste (P12): os mesmos temas, só com primitivas mais afastadas do fundo. O texto chega a 7:1
 * (WCAG AAA) sobre as superfícies e as linhas a 3:1. Não está no Figma: falta a equipa de design confirmar.
 */
const escuroContraste: ColorTokens = {
  ...escuro,
  superficie: { ...escuro.superficie, marca: p.dourado[300], destaque: p.azul[300] },
  texto: { ...escuro.texto, secundario: p.neutro[200], marca: p.dourado[300], perigo: p.vermelho[100], sucesso: p.verde[100], aviso: p.laranja[100] },
  borda: { subtil: p.neutro[400], marca: p.dourado[300], foco: p.azul[200] },
  icone: { ...escuro.icone, secundario: p.neutro[200], marca: p.dourado[300] },
  botao: {
    primario: { fundo: p.dourado[300], texto: p.neutro[950], pressionado: p.dourado[200] },
    secundario: { contorno: p.dourado[300], texto: p.dourado[300] },
    perigo: { fundo: p.vermelho[700], texto: p.neutro[50], pressionado: p.vermelho[900] },
  },
  estado: { desativado: { fundo: p.neutro[800], texto: p.neutro[400] } },
};

const claroContraste: ColorTokens = {
  ...claro,
  superficie: { ...claro.superficie, marca: p.dourado[800], destaque: p.azul[800] },
  texto: { ...claro.texto, secundario: p.neutro[800], marca: p.dourado[800], perigo: p.vermelho[900], sucesso: p.verde[900], aviso: p.laranja[900] },
  borda: { subtil: p.neutro[600], marca: p.dourado[800], foco: p.azul[800] },
  icone: { ...claro.icone, secundario: p.neutro[800], marca: p.dourado[800] },
  botao: {
    primario: { fundo: p.dourado[800], texto: p.neutro[50], pressionado: p.dourado[900] },
    secundario: { contorno: p.dourado[800], texto: p.dourado[800] },
    perigo: { fundo: p.vermelho[700], texto: p.neutro[50], pressionado: p.vermelho[900] },
  },
  estado: { desativado: { fundo: p.neutro[200], texto: p.neutro[600] } },
};

export const themes = { claro, escuro } as const;
export const themesContraste = { claro: claroContraste, escuro: escuroContraste } as const;
export type ThemeName = keyof typeof themes;
