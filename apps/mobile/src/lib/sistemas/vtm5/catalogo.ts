import type { Opcao, Pericia, Sistema } from '../tipos';

/**
 * Vampiro: A Máscara, 5.ª edição (livro base). Sistema proprietário: só nomes, números e resumos nossos,
 * sem descrever os poderes das disciplinas. Os números devem ser confirmados com o livro (ver regras.test.ts).
 *
 * Na ficha: atributos e perícias guardam pontos (1 a 5); um teste lança atributo + perícia em d10.
 */

/** Em V5 a perícia não tem atributo fixo; o atributo aqui é o par mais habitual, que o mestre pode trocar. */
const PERICIAS: Pericia[] = [
  { nome: 'Atletismo', atributo: 'DES', descricao: 'Correr, saltar, trepar e nadar.' },
  { nome: 'Briga', atributo: 'FOR', descricao: 'Lutar com punhos, dentes e garras.' },
  { nome: 'Ofícios', atributo: 'DES', descricao: 'Criar e reparar com as mãos.' },
  { nome: 'Condução', atributo: 'DES', descricao: 'Conduzir depressa e em perseguições.' },
  { nome: 'Armas de Fogo', atributo: 'DES', descricao: 'Disparar, recarregar e cuidar de armas.' },
  { nome: 'Furto', atributo: 'DES', descricao: 'Fechaduras, carteiras e sistemas de alarme.' },
  { nome: 'Armas Brancas', atributo: 'DES', descricao: 'Facas, bastões e espadas.' },
  { nome: 'Furtividade', atributo: 'DES', descricao: 'Mover-se sem ser visto nem ouvido.' },
  { nome: 'Sobrevivência', atributo: 'RAC', descricao: 'Abrigar-se e orientar-se fora da cidade.' },
  { nome: 'Trato com Animais', atributo: 'CAR', descricao: 'Ler e acalmar animais.' },
  { nome: 'Etiqueta', atributo: 'CAR', descricao: 'Saber estar em qualquer círculo social.' },
  { nome: 'Intuição', atributo: 'RAC', descricao: 'Ler emoções e motivações.' },
  { nome: 'Intimidação', atributo: 'CAR', descricao: 'Assustar e impor-se.' },
  { nome: 'Liderança', atributo: 'CAR', descricao: 'Inspirar e comandar.' },
  { nome: 'Atuação', atributo: 'CAR', descricao: 'Música, dança, teatro e oratória.' },
  { nome: 'Persuasão', atributo: 'MAN', descricao: 'Convencer com argumentos.' },
  { nome: 'Manha', atributo: 'RAC', descricao: 'Conhecer as ruas, os contactos e o crime.' },
  { nome: 'Lábia', atributo: 'MAN', descricao: 'Mentir, enganar e esconder intenções.' },
  { nome: 'Erudição', atributo: 'INT', descricao: 'História, arte, línguas e cultura.' },
  { nome: 'Prontidão', atributo: 'RAC', descricao: 'Notar perigos e detalhes à volta.' },
  { nome: 'Finanças', atributo: 'INT', descricao: 'Dinheiro, negócios e lavagem.' },
  { nome: 'Investigação', atributo: 'INT', descricao: 'Seguir pistas e resolver mistérios.' },
  { nome: 'Medicina', atributo: 'INT', descricao: 'Tratar feridas e conhecer o corpo.' },
  { nome: 'Ocultismo', atributo: 'INT', descricao: 'Saber sobre o sobrenatural e o oculto.' },
  { nome: 'Política', atributo: 'INT', descricao: 'Jogos de poder, mortais e da Camarilla.' },
  { nome: 'Ciência', atributo: 'INT', descricao: 'Química, física e biologia.' },
  { nome: 'Tecnologia', atributo: 'INT', descricao: 'Computadores, redes e vigilância.' },
];

const cla = (id: string, nome: string, descricao: string, disciplinas: string[], perdicao: string): Opcao =>
  ({ id, nome, descricao, detalhes: [`Disciplinas: ${disciplinas.join(', ')}`, `Perdição: ${perdicao}`] });

const CLAS: Opcao[] = [
  cla('brujah', 'Brujah', 'Rebeldes apaixonados, com fúria à flor da pele.', ['Rapidez', 'Potência', 'Presença'], 'a fúria vem mais facilmente'),
  cla('gangrel', 'Gangrel', 'Selvagens e solitários, próximos da Besta.', ['Animalismo', 'Fortitude', 'Metamorfose'], 'o frenesi deixa marcas animais'),
  cla('malkavian', 'Malkaviano', 'Videntes marcados por uma perturbação mental.', ['Auspícios', 'Dominação', 'Ofuscação'], 'uma perturbação que se agrava'),
  cla('nosferatu', 'Nosferatu', 'Monstruosos e escondidos, mestres de segredos.', ['Animalismo', 'Ofuscação', 'Potência'], 'aparência repulsiva'),
  cla('toreador', 'Toreador', 'Amantes da beleza, artistas e sedutores.', ['Auspícios', 'Rapidez', 'Presença'], 'a fealdade distrai-os'),
  cla('tremere', 'Tremere', 'Feiticeiros do sangue, outrora uma casa unida.', ['Auspícios', 'Dominação', 'Feitiçaria de Sangue'], 'o seu sangue já não cria laços'),
  cla('ventrue', 'Ventrue', 'Aristocratas que governam, com gostos exigentes.', ['Dominação', 'Fortitude', 'Presença'], 'só se alimentam de um tipo de pessoa'),
  cla('caitiff', 'Caitiff', 'Sem clã conhecido, desprezados pelos outros.', ['Quaisquer duas'], 'malvistos pela sociedade vampírica'),
  cla('sangue-fraco', 'Sangue-fraco', 'Quase humanos, com dons estranhos e alquimia.', ['Alquimia de Sangue-fraco'], 'fragilidades e méritos próprios'),
];

const predador = (id: string, nome: string, descricao: string): Opcao => ({ id, nome, descricao });

/** Como a personagem caça. Cada tipo dá uma especialização, um ponto numa disciplina e vantagens e defeitos (ver livro). */
const PREDADORES: Opcao[] = [
  predador('gato-vadio', 'Gato Vadio', 'Ataca à força, na rua, quem estiver à mão.'),
  predador('ensacador', 'Ensacador', 'Arranja sangue em sacos: hospitais e mercado negro.'),
  predador('sanguessuga', 'Sanguessuga', 'Alimenta-se de outros vampiros.'),
  predador('cutelo', 'Cutelo', 'Alimenta-se da própria família ou de quem lhe está próximo, às escondidas.'),
  predador('consensual', 'Consensual', 'Só bebe de quem aceita.'),
  predador('agricultor', 'Agricultor', 'Recusa-se a beber de humanos e vive de animais.'),
  predador('osiris', 'Osíris', 'Tem seguidores que se oferecem: fãs, crentes ou uma seita.'),
  predador('sonambulo', 'Sonâmbulo', 'Alimenta-se de quem dorme.'),
  predador('rainha-da-cena', 'Rainha da Cena', 'Caça numa subcultura onde é conhecida.'),
  predador('sereia', 'Sereia', 'Seduz as vítimas.'),
];

const GERACOES: Opcao[] = [
  { id: 'cria', nome: 'Cria (14.ª a 16.ª)', descricao: 'Abraçado há pouco, ainda a descobrir as regras.', detalhes: ['Potência de Sangue 0'] },
  { id: 'neonato', nome: 'Neonato (12.ª e 13.ª)', descricao: 'Algumas décadas de não-vida. O ponto de partida habitual.', detalhes: ['Potência de Sangue 1'] },
  { id: 'ancilla', nome: 'Ancilla (10.ª e 11.ª)', descricao: 'Vampiro experiente, com mais poder e mais inimigos.', detalhes: ['Potência de Sangue 2', 'Menos humanidade'] },
];

export const VTM5: Sistema = {
  id: 'vtm5',
  nome: 'Vampiro: A Máscara 5e',
  descricao: 'Horror pessoal · intriga',
  edicao: '5.ª edição (livro base)',
  licenca: {
    tipo: 'proprietaria',
    texto: 'Vampiro: A Máscara e o World of Darkness são marcas da Paradox Interactive. A Alethea só guarda nomes, números e resumos próprios; para as regras e as disciplinas, usa o livro base.',
  },
  dadoBase: 'd10',
  resolucao: {
    modo: 'pool',
    resumo: 'Lança tantos d10 como atributo + perícia. Cada 6 ou mais é um sucesso e cada par de 10 vale 4. Alguns dados são de Fome.',
  },
  atributos: [
    { id: 'FOR', nome: 'Força', descricao: 'Físico: potência e dano em combate.' },
    { id: 'DES', nome: 'Destreza', descricao: 'Físico: agilidade, coordenação e pontaria.' },
    { id: 'VIG', nome: 'Vigor', descricao: 'Físico: resistência; define a Vitalidade.' },
    { id: 'CAR', nome: 'Carisma', descricao: 'Social: encanto e presença.' },
    { id: 'MAN', nome: 'Manipulação', descricao: 'Social: levar os outros a fazer o que queres.' },
    { id: 'AUT', nome: 'Autocontrolo', descricao: 'Social: manter a calma; entra na Força de Vontade.' },
    { id: 'INT', nome: 'Inteligência', descricao: 'Mental: conhecimento e raciocínio.' },
    { id: 'RAC', nome: 'Raciocínio', descricao: 'Mental: reagir depressa e perceber o que se passa.' },
    { id: 'DET', nome: 'Determinação', descricao: 'Mental: foco e teimosia; entra na Força de Vontade.' },
  ],
  geracao: 'Um atributo a 4, três a 3, quatro a 2 e um a 1. Perícias: escolhe um de três modelos (pau para toda a obra, equilibrado ou especialista).',
  pericias: PERICIAS,
  escolhas: [
    { id: 'cla', titulo: 'Clã', ajuda: 'A linhagem do teu vampiro. Define as disciplinas do clã e a perdição.', opcoes: CLAS },
    { id: 'predador', titulo: 'Tipo de predador', ajuda: 'Como caças. Dá uma especialização, um ponto numa disciplina e vantagens e defeitos.', opcoes: PREDADORES },
    { id: 'geracao', titulo: 'Geração', ajuda: 'Quão perto estás de Caim. Define a Potência de Sangue inicial.', opcoes: GERACOES },
  ],
  recursos: [
    { chave: 'vitalidade', nome: 'Vitalidade', descricao: 'Vigor + 3. Dano superficial e agravado.' },
    { chave: 'vontade', nome: 'Força de Vontade', descricao: 'Autocontrolo + Determinação. Gasta-se para relançar dados.' },
    { chave: 'fome', nome: 'Fome', descricao: 'De 0 a 5. Cada ponto troca um dado normal por um dado de Fome.' },
    { chave: 'humanidade', nome: 'Humanidade', descricao: 'Começa em 7. Desce com as Manchas da consciência.' },
    { chave: 'potencia', nome: 'Potência de Sangue', descricao: 'A força do sangue; depende da geração.' },
  ],
  niveis: 'Não há níveis: gasta-se experiência para subir atributos, perícias e disciplinas.',
  guia: {
    resumo: 'Vampiros escondem-se entre os mortais e lutam pela cidade, enquanto a Besta interior os empurra para a monstruosidade. O conflito é tanto político como pessoal.',
    comoJogar: [
      'O mestre diz que atributo e que perícia usar e quantos sucessos são precisos.',
      'Junta tantos d10 como atributo + perícia. Tantos dados como a tua Fome são de Fome (de outra cor).',
      'Cada dado com 6 ou mais é um sucesso; cada par de 10 vale 4 sucessos.',
      'Um crítico com um 10 de Fome é confuso: a Besta mete-se. Falhar com um 1 de Fome é uma falha bestial.',
      'Podes gastar Força de Vontade para relançar até três dados normais.',
    ],
    mestre: [
      'Define a cidade: quem governa, as seitas e onde se caça.',
      'Prepara uma relação ou uma dívida para cada personagem: a intriga nasce daí.',
      'Pede testes de Despertar a Fome quando usarem o sangue.',
      'Lembra a Máscara: os mortais não podem saber.',
    ],
    jogadores: [
      'Escolhe clã, tipo de predador e geração.',
      'Distribui atributos (4, 3, 3, 3, 2, 2, 2, 2, 1) e perícias por um dos modelos.',
      'Escolhe duas disciplinas do clã: uma com 2 pontos e outra com 1.',
      'Escreve as Convicções, as Pedras de Toque e a Ambição.',
    ],
    sessaoZero: [
      'Escolher a cidade e a seita do grupo (Camarilla, Anarquistas ou sem seita).',
      'Combinar os limites: violência, sexualidade e temas de abuso.',
      'Ligar as personagens: coterie, sire comum ou um inimigo partilhado.',
      'Combinar a geração inicial e a experiência extra, se houver.',
    ],
  },
  referencias: [
    {
      titulo: 'Dificuldade (sucessos)',
      linhas: [
        { rotulo: 'Rotina', valor: '1' }, { rotulo: 'Simples', valor: '2' }, { rotulo: 'Moderada', valor: '3' },
        { rotulo: 'Desafiante', valor: '4' }, { rotulo: 'Difícil', valor: '5' }, { rotulo: 'Quase impossível', valor: '6+' },
      ],
    },
    {
      titulo: 'Modelos de perícias',
      linhas: [
        { rotulo: 'Pau para toda a obra', valor: '1×3, 8×2, 10×1' },
        { rotulo: 'Equilibrado', valor: '3×3, 5×2, 7×1' },
        { rotulo: 'Especialista', valor: '1×4, 3×3, 3×2, 3×1' },
      ],
    },
  ],
  assistente: true,
};
