import type { Sistema } from '../tipos';

/**
 * Sistema próprio: a mesa define as regras. A ficha aceita atributos e perícias livres,
 * e o teste usa o modo escolhido (d20, d100, pool de d10 ou o de Ordem).
 */
export const PROPRIO: Sistema = {
  id: 'proprio',
  nome: 'Sistema próprio',
  descricao: 'Personaliza as regras da tua mesa',
  edicao: 'Regras da casa',
  licenca: {
    tipo: 'aberta',
    texto: 'As regras são da vossa mesa. Se adaptarem um sistema publicado, respeitem a licença dele.',
  },
  dadoBase: 'd20',
  resolucao: {
    modo: 'd20',
    resumo: 'Por omissão, 1d20 + atributo + perícia contra uma dificuldade. Na ficha podes escolher outro modo: d100, pool de d10 ou o de Ordem.',
  },
  atributos: [],
  geracao: 'Combinem os atributos na sessão zero. A ficha aceita os nomes e valores que quiserem.',
  pericias: [],
  escolhas: [],
  recursos: [
    { chave: 'pv', nome: 'Pontos de Vida', descricao: 'Ou o nome que a vossa mesa usar.' },
  ],
  niveis: 'Definidos pela mesa.',
  guia: {
    resumo: 'Um jogo feito por vocês, ou um sistema que a Alethea ainda não conhece. As notas, os dados e a mesa funcionam na mesma.',
    comoJogar: [
      'Escolham como se resolve um teste: rolar alto (d20), rolar baixo (d100) ou contar sucessos (pool de d10).',
      'Escrevam a regra nas Regras da casa, para todos a terem à mão.',
      'Guardem as fórmulas de dano e de poderes no Dados, para lançar com um toque.',
    ],
    mestre: [
      'Escreve as regras essenciais numa página: teste, combate, dano e recuperação.',
      'Prepara uma ficha de exemplo para os jogadores copiarem.',
      'Testa as regras numa cena curta antes da primeira sessão.',
    ],
    jogadores: [
      'Cria a ficha com os atributos e as perícias combinados.',
      'Guarda as fórmulas que vais usar mais vezes.',
    ],
    sessaoZero: [
      'Combinar como se resolve um teste e qual é o dado base.',
      'Definir os atributos, as perícias e os recursos (vida, mana…).',
      'Combinar o tom, os limites e a frequência das sessões.',
    ],
  },
  referencias: [],
  assistente: false,
};
