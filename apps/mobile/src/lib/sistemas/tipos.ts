/** Catálogo de um sistema de RPG: o que a app precisa para criar personagens, lançar testes e começar a jogar. */
export type SistemaId = 'dnd5e' | 'ordem' | 'pf2e' | 'coc7' | 'vtm5' | 't20' | 'proprio';

/** Como o serviço Dados resolve um teste neste sistema. */
export type Modo = 'd20' | 'd100' | 'pool' | 'ordem' | '2d6';

export type Atributo = { id: string; nome: string; descricao: string };
export type Pericia = { nome: string; atributo: string; descricao: string };

/** Uma opção de escolha no assistente (origem, classe, clã…). */
export type Opcao = {
  id: string;
  nome: string;
  descricao: string;
  /** Perícias que dá já treinadas. */
  pericias?: string[];
  /** Linhas curtas mostradas no cartão ("PV 20 + VIG", "Ocultismo e Vontade"). */
  detalhes?: string[];
  /** Perícias a escolher pelo jogador: quantas e de que lista (sem lista = qualquer uma). */
  escolherPericias?: { quantas: number; de?: string[] };
  /** Atributos que esta opção pode subir (antecedentes de D&D 2024: +2/+1 ou +1/+1/+1). */
  aumentos?: string[];
  /** Dado de vida da classe (D&D), ex.: 10 para d10. */
  dadoVida?: number;
  /** Atributos com proficiência em salvaguardas (D&D). */
  salvaguardas?: string[];
};

export type Escolha = { id: string; titulo: string; ajuda: string; opcoes: Opcao[] };
export type Recurso = { chave: string; nome: string; descricao: string };
export type Referencia = { titulo: string; linhas: { rotulo: string; valor: string }[] };

export type Guia = {
  /** O que é o jogo, em duas ou três frases. */
  resumo: string;
  /** Como se resolve um teste, passo a passo. */
  comoJogar: string[];
  mestre: string[];
  jogadores: string[];
  /** O que combinar na sessão zero, específico deste sistema. */
  sessaoZero: string[];
};

export type Sistema = {
  id: SistemaId;
  nome: string;
  /** Frase curta para listas ("Investigação · paranormal"). */
  descricao: string;
  edicao: string;
  licenca: { tipo: 'aberta' | 'proprietaria'; texto: string };
  dadoBase: string;
  resolucao: { modo: Modo; resumo: string };
  atributos: Atributo[];
  /** Como se geram os atributos na criação. */
  geracao: string;
  pericias: Pericia[];
  escolhas: Escolha[];
  recursos: Recurso[];
  niveis: string;
  guia: Guia;
  referencias: Referencia[];
  /** Tem assistente de criação completo. */
  assistente: boolean;
  /** Só num catálogo personalizado pela campanha: o nome da variante da mesa e as notas do mestre sobre as mudanças. */
  variante?: string;
  notasDaMesa?: string;
};

/** Versão curta para listas e escolhas (todos os sistemas a têm, mesmo sem catálogo completo). */
export type ResumoSistema = { id: SistemaId; nome: string; descricao: string };
