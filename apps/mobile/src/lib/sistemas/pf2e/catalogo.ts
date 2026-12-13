import type { Opcao, Pericia, Sistema } from '../tipos';

/**
 * Pathfinder 2e Remaster (Player Core 1 e 2), sob a licença ORC. Sem assistente: a ficha é preenchida à mão.
 * Na ficha: os atributos guardam o modificador (−1 a +4 no nível 1) e o bónus da perícia guarda a proficiência
 * já com o nível (treinado = nível + 2). Os números devem ser confirmados com o livro.
 */

const PERICIAS: Pericia[] = [
  { nome: 'Acrobacia', atributo: 'DES', descricao: 'Equilíbrio, quedas e escapar a agarrões.' },
  { nome: 'Arcanismo', atributo: 'INT', descricao: 'Magia arcana e criaturas mágicas.' },
  { nome: 'Atletismo', atributo: 'FOR', descricao: 'Escalar, nadar, saltar e derrubar.' },
  { nome: 'Artesanato', atributo: 'INT', descricao: 'Criar e reparar objetos e itens mágicos.' },
  { nome: 'Enganação', atributo: 'CAR', descricao: 'Mentir, fintar e disfarçar-se.' },
  { nome: 'Diplomacia', atributo: 'CAR', descricao: 'Convencer, pedir favores e recolher informação.' },
  { nome: 'Intimidação', atributo: 'CAR', descricao: 'Assustar e coagir.' },
  { nome: 'Saber', atributo: 'INT', descricao: 'Um tema específico (Saber de taberna, de guerra…).' },
  { nome: 'Medicina', atributo: 'SAB', descricao: 'Primeiros socorros e tratar venenos e doenças.' },
  { nome: 'Natureza', atributo: 'SAB', descricao: 'Animais, plantas e magia primordial.' },
  { nome: 'Ocultismo', atributo: 'INT', descricao: 'Mistérios, filosofias estranhas e magia oculta.' },
  { nome: 'Atuação', atributo: 'CAR', descricao: 'Música, dança e espetáculo.' },
  { nome: 'Religião', atributo: 'SAB', descricao: 'Deuses, magia divina e mortos-vivos.' },
  { nome: 'Sociedade', atributo: 'INT', descricao: 'Culturas, leis, línguas e falsificações.' },
  { nome: 'Furtividade', atributo: 'DES', descricao: 'Esconder-se e mover-se sem ser notado.' },
  { nome: 'Sobrevivência', atributo: 'SAB', descricao: 'Rastos, orientação e viver ao ar livre.' },
  { nome: 'Ladroagem', atributo: 'DES', descricao: 'Fechaduras, armadilhas e bolsos alheios.' },
];

const ascendencia = (id: string, nome: string, pv: number, descricao: string): Opcao => ({ id, nome, descricao, detalhes: [`${pv} PV`] });
const ASCENDENCIAS: Opcao[] = [
  ascendencia('anao', 'Anão', 10, 'Resistentes, tradicionais e mestres da pedra.'),
  ascendencia('elfo', 'Elfo', 6, 'Longevos, ágeis e próximos da magia.'),
  ascendencia('gnomo', 'Gnomo', 8, 'Pequenos, curiosos, com sangue das fadas.'),
  ascendencia('goblin', 'Goblin', 6, 'Pequenos, rijos e de boa disposição perigosa.'),
  ascendencia('halfling', 'Halfling', 6, 'Pequenos, sortudos e corajosos.'),
  ascendencia('humano', 'Humano', 8, 'Versáteis e ambiciosos.'),
  ascendencia('leshy', 'Leshy', 8, 'Espíritos da natureza num corpo de plantas.'),
  ascendencia('orc', 'Orc', 10, 'Fortes, orgulhosos e difíceis de derrubar.'),
];

const classe = (id: string, nome: string, pv: number, chave: string, descricao: string): Opcao =>
  ({ id, nome, descricao, detalhes: [`${pv} + CON PV por nível`, `Atributo-chave: ${chave}`] });
const CLASSES: Opcao[] = [
  classe('alquimista', 'Alquimista', 8, 'INT', 'Cria bombas, elixires e venenos.'),
  classe('barbaro', 'Bárbaro', 12, 'FOR', 'Luta em fúria, aguenta e bate forte.'),
  classe('bardo', 'Bardo', 8, 'CAR', 'Magia oculta através da arte.'),
  classe('campeao', 'Campeão', 10, 'FOR ou DES', 'Guerreiro sagrado que protege os aliados.'),
  classe('clerigo', 'Clérigo', 8, 'SAB', 'Servo de um deus, cura e abençoa.'),
  classe('druida', 'Druida', 8, 'SAB', 'Magia primordial e ligação à natureza.'),
  classe('guerreiro', 'Guerreiro', 10, 'FOR ou DES', 'O melhor com armas: mais preciso que todos.'),
  classe('investigador', 'Investigador', 8, 'INT', 'Planeia o golpe antes de o dar.'),
  classe('monge', 'Monge', 10, 'FOR ou DES', 'Artes marciais e movimento.'),
  classe('oraculo', 'Oráculo', 8, 'CAR', 'Magia divina com uma maldição que cresce.'),
  classe('patrulheiro', 'Patrulheiro', 10, 'FOR ou DES', 'Caçador que marca a presa.'),
  classe('ladino', 'Ladino', 8, 'DES (ou outro)', 'Perícias, furtividade e ataques furtivos.'),
  classe('feiticeiro', 'Feiticeiro', 6, 'CAR', 'Magia no sangue, de qualquer tradição.'),
  classe('espadachim', 'Espadachim', 10, 'DES', 'Estilo e bravata em combate.'),
  classe('bruxa', 'Bruxa', 6, 'INT', 'Aprende magia de um patrono através do familiar.'),
  classe('mago', 'Mago', 6, 'INT', 'Estuda a magia arcana nos livros.'),
];

export const PF2E: Sistema = {
  id: 'pf2e',
  nome: 'Pathfinder 2e',
  descricao: 'Fantasia · regras avançadas',
  edicao: 'Remaster (Player Core)',
  licenca: {
    tipo: 'aberta',
    texto: 'Regras do Pathfinder Second Edition Remaster da Paizo Inc., usadas sob a licença ORC (Open RPG Creative). Pathfinder é marca da Paizo; a Alethea não é afiliada.',
  },
  dadoBase: 'd20',
  resolucao: {
    modo: 'd20',
    resumo: 'Lança 1d20 e soma o modificador e a proficiência. Supera a CD em 10 para um sucesso crítico; falha por 10 para uma falha crítica. O 20 natural sobe um grau e o 1 desce.',
  },
  atributos: [
    { id: 'FOR', nome: 'Força', descricao: 'Dano corpo a corpo e Atletismo.' },
    { id: 'DES', nome: 'Destreza', descricao: 'CA, Reflexos e ataques à distância.' },
    { id: 'CON', nome: 'Constituição', descricao: 'PV e Fortitude.' },
    { id: 'INT', nome: 'Inteligência', descricao: 'Perícias treinadas e línguas.' },
    { id: 'SAB', nome: 'Sabedoria', descricao: 'Perceção e Vontade.' },
    { id: 'CAR', nome: 'Carisma', descricao: 'Influência e algumas magias.' },
  ],
  geracao: 'Todos começam em +0. A ascendência, o antecedente, a classe e quatro aumentos livres dão +1 cada (máximo +4 no nível 1).',
  pericias: PERICIAS,
  escolhas: [
    { id: 'ascendencia', titulo: 'Ascendência', ajuda: 'O teu povo. Dá PV, tamanho, velocidade e talentos de ascendência.', opcoes: ASCENDENCIAS },
    { id: 'classe', titulo: 'Classe', ajuda: 'O teu papel. Dá PV por nível, o atributo-chave e as proficiências.', opcoes: CLASSES },
  ],
  recursos: [
    { chave: 'pv', nome: 'Pontos de Vida', descricao: 'PV da ascendência + (PV da classe + CON) por nível.' },
    { chave: 'heroismo', nome: 'Pontos de Heroísmo', descricao: 'Começa com 1 por sessão; gasta-se para relançar.' },
  ],
  niveis: 'Do nível 1 ao 20. A proficiência soma o nível: treinado +2, perito +4, mestre +6, lendário +8.',
  guia: {
    resumo: 'Fantasia heroica com escolhas táticas a cada nível. Três ações por turno e quatro graus de sucesso tornam cada decisão importante.',
    comoJogar: [
      'Em cada turno tens três ações (andar, atacar, levantar o escudo…) e uma reação.',
      'Num teste, lança 1d20 e soma o modificador do atributo e a proficiência (nível + 2 se treinado).',
      'Iguala a CD para um sucesso; supera-a em 10 para um sucesso crítico.',
      'Falhar por 10 ou mais é uma falha crítica. O 20 natural sobe um grau; o 1 desce.',
      'O segundo ataque no mesmo turno leva −5 e o terceiro −10.',
    ],
    mestre: [
      'Usa o orçamento de XP para montar encontros (trivial, baixo, moderado, severo).',
      'Usa a tabela de CD por nível para testes de perícia.',
      'Dá Pontos de Heroísmo no início da sessão e por boas jogadas.',
      'Explica as condições (Assustado, Desequilibrado…) quando aparecem.',
    ],
    jogadores: [
      'Escolhe ascendência, antecedente e classe; aplica os aumentos de atributos.',
      'Anota a proficiência em perícias, salvaguardas, Perceção e armas.',
      'Escolhe os talentos de nível 1 (ascendência, classe e perícia, se houver).',
      'Planeia como usar as três ações em cada turno.',
    ],
    sessaoZero: [
      'Combinar o nível inicial e se se usa a regra de progressão sem nível.',
      'Decidir se há ascendências ou classes raras permitidas.',
      'Explicar o que liga o grupo (antecedentes ligados, patrono comum).',
      'Combinar a frequência de descansos e de compras.',
    ],
  },
  referencias: [
    {
      titulo: 'CD simples',
      linhas: [
        { rotulo: 'Sem treino', valor: '10' }, { rotulo: 'Treinado', valor: '15' }, { rotulo: 'Perito', valor: '20' },
        { rotulo: 'Mestre', valor: '30' }, { rotulo: 'Lendário', valor: '40' },
      ],
    },
    {
      titulo: 'Proficiência',
      linhas: [
        { rotulo: 'Sem treino', valor: '+0' }, { rotulo: 'Treinado', valor: 'nível + 2' }, { rotulo: 'Perito', valor: 'nível + 4' },
        { rotulo: 'Mestre', valor: 'nível + 6' }, { rotulo: 'Lendário', valor: 'nível + 8' },
      ],
    },
  ],
  assistente: false,
};
