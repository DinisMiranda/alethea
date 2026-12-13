import type { Opcao, Pericia, Sistema } from '../tipos';

/**
 * Tormenta20, edição Jogo do Ano. Sistema proprietário: só nomes, números e resumos nossos. Sem assistente.
 * Na ficha: os atributos guardam o valor (−1 a +4 no nível 1) e o bónus da perícia guarda treino + metade do nível.
 * Os números devem ser confirmados com o livro.
 */

const PERICIAS: Pericia[] = [
  { nome: 'Acrobacia', atributo: 'DES', descricao: 'Equilíbrio, saltos e escapar.' },
  { nome: 'Adestramento', atributo: 'CAR', descricao: 'Lidar com animais.' },
  { nome: 'Atletismo', atributo: 'FOR', descricao: 'Correr, escalar e nadar.' },
  { nome: 'Atuação', atributo: 'CAR', descricao: 'Música, dança e espetáculo.' },
  { nome: 'Cavalgar', atributo: 'DES', descricao: 'Montar e combater montado.' },
  { nome: 'Conhecimento', atributo: 'INT', descricao: 'Saber geral, línguas e história.' },
  { nome: 'Cura', atributo: 'SAB', descricao: 'Tratar ferimentos, venenos e doenças.' },
  { nome: 'Diplomacia', atributo: 'CAR', descricao: 'Convencer e mudar atitudes.' },
  { nome: 'Enganação', atributo: 'CAR', descricao: 'Mentir, fintar e disfarçar.' },
  { nome: 'Fortitude', atributo: 'CON', descricao: 'Resistir a venenos, doenças e cansaço.' },
  { nome: 'Furtividade', atributo: 'DES', descricao: 'Esconder-se e seguir sem ser notado.' },
  { nome: 'Guerra', atributo: 'INT', descricao: 'Estratégia, táticas e máquinas de guerra.' },
  { nome: 'Iniciativa', atributo: 'DES', descricao: 'Agir primeiro em combate.' },
  { nome: 'Intimidação', atributo: 'CAR', descricao: 'Assustar e coagir.' },
  { nome: 'Intuição', atributo: 'SAB', descricao: 'Perceber intenções e mentiras.' },
  { nome: 'Investigação', atributo: 'INT', descricao: 'Procurar pistas e informações.' },
  { nome: 'Jogatina', atributo: 'CAR', descricao: 'Jogos de azar e apostas.' },
  { nome: 'Ladinagem', atributo: 'DES', descricao: 'Fechaduras, armadilhas e furtos.' },
  { nome: 'Luta', atributo: 'FOR', descricao: 'Ataques corpo a corpo.' },
  { nome: 'Misticismo', atributo: 'INT', descricao: 'Magia, itens mágicos e criaturas arcanas.' },
  { nome: 'Nobreza', atributo: 'INT', descricao: 'Etiqueta, leis e linhagens.' },
  { nome: 'Ofício', atributo: 'INT', descricao: 'Fabricar e reparar (escolhe um ofício).' },
  { nome: 'Percepção', atributo: 'SAB', descricao: 'Notar o que está à volta.' },
  { nome: 'Pilotagem', atributo: 'DES', descricao: 'Conduzir veículos e barcos.' },
  { nome: 'Pontaria', atributo: 'DES', descricao: 'Ataques à distância.' },
  { nome: 'Reflexos', atributo: 'DES', descricao: 'Esquivar-se de perigos.' },
  { nome: 'Religião', atributo: 'SAB', descricao: 'Deuses, ritos e criaturas divinas.' },
  { nome: 'Sobrevivência', atributo: 'SAB', descricao: 'Rastos e vida ao ar livre.' },
  { nome: 'Vontade', atributo: 'SAB', descricao: 'Resistir a medo e controlo mental.' },
];

const op = (id: string, nome: string, descricao: string, detalhes?: string[]): Opcao => ({ id, nome, descricao, detalhes });

const RACAS: Opcao[] = [
  op('humano', 'Humano', 'Versáteis: sobem três atributos e ganham perícias ou poderes extra.'),
  op('anao', 'Anão', 'Robustos e teimosos, filhos da montanha.'),
  op('dahllan', 'Dahllan', 'Meio-dríades ligadas às plantas.'),
  op('elfo', 'Elfo', 'Graciosos e mágicos, com um reino perdido.'),
  op('goblin', 'Goblin', 'Pequenos, engenhosos e difíceis de matar.'),
  op('lefou', 'Lefou', 'Tocados pela Tormenta, com deformações e poderes.'),
  op('minotauro', 'Minotauro', 'Fortes e orgulhosos, de um antigo império.'),
  op('qareen', 'Qareen', 'Descendentes de génios, generosos e mágicos.'),
  op('golem', 'Golem', 'Construtos com alma, que não comem nem dormem.'),
  op('hynne', 'Hynne', 'Pequenos, ágeis e sortudos.'),
  op('kliren', 'Kliren', 'Pequenos inventores de mente rápida.'),
  op('medusa', 'Medusa', 'Cabelo de serpentes e olhar que petrifica.'),
  op('osteon', 'Osteon', 'Esqueletos que voltaram com consciência.'),
  op('sereia', 'Sereia/Tritão', 'Gente do mar que também anda em terra.'),
  op('silfide', 'Sílfide', 'Pequenas fadas do ar, com asas.'),
  op('suraggel', 'Suraggel', 'Descendentes de seres celestiais ou infernais.'),
  op('trog', 'Trog', 'Homens-lagarto das cavernas, temíveis em combate.'),
];

const classe = (id: string, nome: string, pv: string, pm: string, descricao: string) => op(id, nome, descricao, [`PV ${pv}`, `PM ${pm}`]);
const CLASSES: Opcao[] = [
  classe('arcanista', 'Arcanista', '8 + CON', '6 por nível', 'Mago, feiticeiro ou bruxo: magia arcana.'),
  classe('barbaro', 'Bárbaro', '24 + CON', '3 por nível', 'Fúria e resistência.'),
  classe('bardo', 'Bardo', '12 + CON', '4 por nível', 'Música mágica e inspiração.'),
  classe('bucaneiro', 'Bucaneiro', '16 + CON', '3 por nível', 'Espadachim audacioso.'),
  classe('cacador', 'Caçador', '16 + CON', '4 por nível', 'Rastreador e combatente da natureza.'),
  classe('cavaleiro', 'Cavaleiro', '20 + CON', '3 por nível', 'Defensor de armadura pesada e código de honra.'),
  classe('clerigo', 'Clérigo', '16 + CON', '5 por nível', 'Servo de um deus do Panteão.'),
  classe('druida', 'Druida', '16 + CON', '4 por nível', 'Magia da natureza e formas animais.'),
  classe('guerreiro', 'Guerreiro', '20 + CON', '3 por nível', 'Mestre de armas e de técnicas de combate.'),
  classe('inventor', 'Inventor', '12 + CON', '4 por nível', 'Engenhocas, alquimia e invenções.'),
  classe('ladino', 'Ladino', '12 + CON', '4 por nível', 'Perícias, truques e ataques furtivos.'),
  classe('lutador', 'Lutador', '20 + CON', '3 por nível', 'Briga de mãos nuas.'),
  classe('nobre', 'Nobre', '16 + CON', '4 por nível', 'Lidera, inspira e manda.'),
  classe('paladino', 'Paladino', '20 + CON', '3 por nível', 'Guerreiro sagrado de um deus.'),
];

export const T20: Sistema = {
  id: 't20',
  nome: 'Tormenta20',
  descricao: 'Fantasia · aventura',
  edicao: 'Jogo do Ano',
  licenca: {
    tipo: 'proprietaria',
    texto: 'Tormenta20 é marca da Jambô Editora. A Alethea só guarda nomes, números e resumos próprios; para as regras completas, usa o livro Jogo do Ano.',
  },
  dadoBase: 'd20',
  resolucao: {
    modo: 'd20',
    resumo: 'Lança 1d20 e soma o atributo e o bónus da perícia (metade do nível + treino). Iguala ou supera a CD.',
  },
  atributos: [
    { id: 'FOR', nome: 'Força', descricao: 'Potência física e dano corpo a corpo.' },
    { id: 'DES', nome: 'Destreza', descricao: 'Agilidade, reflexos e pontaria.' },
    { id: 'CON', nome: 'Constituição', descricao: 'Saúde e PV.' },
    { id: 'INT', nome: 'Inteligência', descricao: 'Raciocínio e perícias treinadas.' },
    { id: 'SAB', nome: 'Sabedoria', descricao: 'Perceção e força de vontade.' },
    { id: 'CAR', nome: 'Carisma', descricao: 'Presença e influência.' },
  ],
  geracao: 'Compra com 10 pontos (todos começam em 0; podes baixar até −1 para ganhar pontos) ou lança os dados, como o mestre preferir. Depois aplica os modificadores da raça.',
  pericias: PERICIAS,
  escolhas: [
    { id: 'raca', titulo: 'Raça', ajuda: 'O teu povo em Arton. Ajusta atributos e dá habilidades.', opcoes: RACAS },
    { id: 'classe', titulo: 'Classe', ajuda: 'O teu papel. Define PV, PM e perícias.', opcoes: CLASSES },
  ],
  recursos: [
    { chave: 'pv', nome: 'Pontos de Vida', descricao: 'A 0 ficas a sangrar; a −10 (ou metade dos PV) morres.' },
    { chave: 'pm', nome: 'Pontos de Mana', descricao: 'Gastam-se em magias e habilidades.' },
  ],
  niveis: 'Do nível 1 ao 20. O treino dá +2 (níveis 1–6), +4 (7–14) e +6 (15+), somado a metade do nível.',
  guia: {
    resumo: 'Aventura épica em Arton, um mundo de fantasia brasileiro ameaçado pela Tormenta. Heróis, deuses e muita ação.',
    comoJogar: [
      'O mestre diz a CD e a perícia.',
      'Lança 1d20 e soma o atributo da perícia.',
      'Soma metade do teu nível e, se fores treinado, o bónus de treino.',
      'Iguala ou supera a CD. Um 20 natural nos ataques pode ser crítico.',
    ],
    mestre: [
      'Escolhe uma região de Arton e um gancho para a primeira aventura.',
      'Usa a tabela de CD e o ND dos inimigos para equilibrar encontros.',
      'Explica o papel dos deuses: devotos têm obrigações.',
      'Tem à mão as fichas dos inimigos.',
    ],
    jogadores: [
      'Escolhe raça, origem e classe; distribui os atributos.',
      'Anota as perícias treinadas e os poderes iniciais.',
      'Calcula PV, PM e Defesa (10 + DES + armadura).',
      'Escolhe se és devoto de um deus.',
    ],
    sessaoZero: [
      'Combinar o nível inicial e o método de atributos (pontos ou dados).',
      'Escolher a região e o tom (heroico, sombrio, cómico).',
      'Ligar as personagens: guilda, missão comum ou acaso.',
      'Decidir se se usam regras opcionais do Jogo do Ano.',
    ],
  },
  referencias: [
    {
      titulo: 'Classes de Dificuldade (CD)',
      linhas: [
        { rotulo: 'Muito fácil', valor: '0' }, { rotulo: 'Fácil', valor: '5' }, { rotulo: 'Média', valor: '10' },
        { rotulo: 'Difícil', valor: '15' }, { rotulo: 'Desafiadora', valor: '20' }, { rotulo: 'Formidável', valor: '25' },
        { rotulo: 'Heroica', valor: '30' }, { rotulo: 'Quase impossível', valor: '40' },
      ],
    },
    {
      titulo: 'Treino',
      linhas: [{ rotulo: 'Níveis 1–6', valor: '+2' }, { rotulo: 'Níveis 7–14', valor: '+4' }, { rotulo: 'Níveis 15–20', valor: '+6' }],
    },
  ],
  assistente: false,
};
