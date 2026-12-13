import type { Opcao, Pericia, Sistema } from '../tipos';

/**
 * D&D 5e, regras de 2024. As regras base vêm do SRD 5.2 (CC-BY-4.0); os antecedentes que não estão no SRD
 * ficam só com nomes, números e resumos escritos por nós. Os números devem ser confirmados com o livro.
 *
 * Na ficha: os atributos guardam a pontuação (3 a 20) e o bónus de cada perícia guarda só a proficiência
 * (+2 ao nível 1, o dobro com especialização). O serviço Dados soma o modificador da pontuação.
 */

const PERICIAS: Pericia[] = [
  { nome: 'Acrobacia', atributo: 'DES', descricao: 'Equilíbrio, cambalhotas e manter-se de pé.' },
  { nome: 'Arcanismo', atributo: 'INT', descricao: 'Magia, planos e tradições arcanas.' },
  { nome: 'Atletismo', atributo: 'FOR', descricao: 'Saltar, nadar, escalar e agarrar.' },
  { nome: 'Atuação', atributo: 'CAR', descricao: 'Música, dança, teatro e contar histórias.' },
  { nome: 'Enganação', atributo: 'CAR', descricao: 'Mentir de forma convincente.' },
  { nome: 'Furtividade', atributo: 'DES', descricao: 'Esconder-se e mover-se sem ruído.' },
  { nome: 'História', atributo: 'INT', descricao: 'Reinos, guerras e lendas do passado.' },
  { nome: 'Intimidação', atributo: 'CAR', descricao: 'Ameaçar e impor respeito.' },
  { nome: 'Intuição', atributo: 'SAB', descricao: 'Ler intenções e perceber mentiras.' },
  { nome: 'Investigação', atributo: 'INT', descricao: 'Procurar pistas e deduzir.' },
  { nome: 'Lidar com Animais', atributo: 'SAB', descricao: 'Acalmar, treinar e montar animais.' },
  { nome: 'Medicina', atributo: 'SAB', descricao: 'Estabilizar feridos e diagnosticar doenças.' },
  { nome: 'Natureza', atributo: 'INT', descricao: 'Plantas, animais, terreno e clima.' },
  { nome: 'Percepção', atributo: 'SAB', descricao: 'Ver, ouvir e reparar no que te rodeia.' },
  { nome: 'Persuasão', atributo: 'CAR', descricao: 'Convencer com tato e boa vontade.' },
  { nome: 'Prestidigitação', atributo: 'DES', descricao: 'Mãos rápidas: truques, roubos e esconder objetos.' },
  { nome: 'Religião', atributo: 'INT', descricao: 'Deuses, cultos e ritos sagrados.' },
  { nome: 'Sobrevivência', atributo: 'SAB', descricao: 'Seguir rastos, caçar e orientar-se.' },
];

const especie = (id: string, nome: string, descricao: string, detalhes: string[], extra: Partial<Opcao> = {}): Opcao =>
  ({ id, nome, descricao, detalhes, ...extra });

/** Espécies (2024): não dão atributos; dão tamanho, deslocamento e traços. */
const ESPECIES: Opcao[] = [
  especie('aasimar', 'Aasimar', 'Mortais com uma centelha celestial, capazes de curar e de brilhar.', ['Deslocamento 9 m', 'Visão no escuro', 'Mãos curativas']),
  especie('draconato', 'Draconato', 'Descendentes de dragões, com sopro e resistência a um elemento.', ['Deslocamento 9 m', 'Sopro de dragão', 'Resistência ao elemento do antepassado']),
  especie('anao', 'Anão', 'Robustos e teimosos, feitos para a pedra e para o metal.', ['Deslocamento 9 m', 'Visão no escuro', 'Resistência a veneno', 'Mais PV por nível']),
  especie('elfo', 'Elfo', 'Longevos e ligados à magia, não dormem: entram em transe.', ['Deslocamento 9 m', 'Visão no escuro', 'Uma perícia: Intuição, Percepção ou Sobrevivência'],
    { escolherPericias: { quantas: 1, de: ['Intuição', 'Percepção', 'Sobrevivência'] } }),
  especie('gnomo', 'Gnomo', 'Pequenos, curiosos e resistentes à magia da mente.', ['Pequeno', 'Deslocamento 9 m', 'Visão no escuro', 'Astúcia gnómica']),
  especie('golias', 'Golias', 'Gigantes entre os mortais, com dons herdados dos gigantes.', ['Deslocamento 10,5 m', 'Constituição poderosa', 'Dom dos gigantes']),
  especie('halfling', 'Halfling', 'Pequenos, corajosos e com uma sorte que não se explica.', ['Pequeno', 'Deslocamento 9 m', 'Sortudo', 'Corajoso']),
  especie('humano', 'Humano', 'Adaptáveis e ambiciosos, aprendem de tudo um pouco.', ['Deslocamento 9 m', 'Uma perícia à escolha', 'Um talento de origem a mais'],
    { escolherPericias: { quantas: 1 } }),
  especie('orc', 'Orc', 'Fortes e incansáveis, recusam-se a cair.', ['Deslocamento 9 m', 'Visão no escuro', 'Resistência implacável', 'Pico de adrenalina']),
  especie('tiefling', 'Tiefling', 'Marcados por uma herança infernal, com magia inata.', ['Deslocamento 9 m', 'Visão no escuro', 'Legado infernal (magia)']),
];

/** Antecedentes (2024): três atributos (+2/+1 ou +1/+1/+1), duas perícias e um talento de origem. */
const antecedente = (id: string, nome: string, descricao: string, aumentos: string[], pericias: string[], talento: string): Opcao =>
  ({ id, nome, descricao, aumentos, pericias, detalhes: [`Atributos: ${aumentos.join(', ')}`, pericias.join(' e '), `Talento: ${talento}`] });

const ANTECEDENTES: Opcao[] = [
  antecedente('acolito', 'Acólito', 'Serviste num templo e conheces os ritos.', ['INT', 'SAB', 'CAR'], ['Intuição', 'Religião'], 'Iniciado em magia (clérigo)'),
  antecedente('artesao', 'Artesão', 'Aprendeste um ofício numa oficina.', ['FOR', 'DES', 'INT'], ['Investigação', 'Persuasão'], 'Artífice'),
  antecedente('charlatao', 'Charlatão', 'Vivias de esquemas e identidades falsas.', ['DES', 'CON', 'CAR'], ['Enganação', 'Prestidigitação'], 'Habilidoso'),
  antecedente('criminoso', 'Criminoso', 'Ganhavas a vida do lado errado da lei.', ['DES', 'CON', 'INT'], ['Furtividade', 'Prestidigitação'], 'Alerta'),
  antecedente('artista', 'Artista', 'Viajavas de palco em palco.', ['FOR', 'DES', 'CAR'], ['Acrobacia', 'Atuação'], 'Músico'),
  antecedente('agricultor', 'Agricultor', 'Cresceste a trabalhar a terra.', ['FOR', 'CON', 'SAB'], ['Lidar com Animais', 'Natureza'], 'Resistente'),
  antecedente('guarda', 'Guarda', 'Vigiavas muralhas e portões.', ['FOR', 'INT', 'SAB'], ['Atletismo', 'Percepção'], 'Alerta'),
  antecedente('guia', 'Guia', 'Levavas viajantes por terras selvagens.', ['DES', 'CON', 'SAB'], ['Furtividade', 'Sobrevivência'], 'Iniciado em magia (druida)'),
  antecedente('eremita', 'Eremita', 'Viveste isolado, a pensar e a curar.', ['CON', 'SAB', 'CAR'], ['Medicina', 'Religião'], 'Curandeiro'),
  antecedente('mercador', 'Mercador', 'Compravas e vendias de cidade em cidade.', ['CON', 'INT', 'CAR'], ['Lidar com Animais', 'Persuasão'], 'Sortudo'),
  antecedente('nobre', 'Nobre', 'Nasceste com título, terras e obrigações.', ['FOR', 'INT', 'CAR'], ['História', 'Persuasão'], 'Habilidoso'),
  antecedente('sabio', 'Sábio', 'Passaste anos entre livros e mestres.', ['CON', 'INT', 'SAB'], ['Arcanismo', 'História'], 'Iniciado em magia (mago)'),
  antecedente('marinheiro', 'Marinheiro', 'Viveste no mar, entre tempestades e portos.', ['FOR', 'DES', 'SAB'], ['Acrobacia', 'Percepção'], 'Brigão de taberna'),
  antecedente('escriba', 'Escriba', 'Copiavas e guardavas registos importantes.', ['DES', 'INT', 'SAB'], ['Investigação', 'Percepção'], 'Habilidoso'),
  antecedente('soldado', 'Soldado', 'Treinaste e combateste num exército.', ['FOR', 'DES', 'CON'], ['Atletismo', 'Intimidação'], 'Atacante selvagem'),
  antecedente('viandante', 'Viandante', 'Cresceste na rua, a sobreviver como podias.', ['DES', 'SAB', 'CAR'], ['Furtividade', 'Intuição'], 'Sortudo'),
];

const classe = (id: string, nome: string, descricao: string, dadoVida: number, salvaguardas: string[], quantas: number, de: string[] | null, principal: string): Opcao => ({
  id, nome, descricao, dadoVida, salvaguardas,
  escolherPericias: de ? { quantas, de } : { quantas },
  detalhes: [`d${dadoVida} de vida`, `Atributo principal: ${principal}`, `Salvaguardas: ${salvaguardas.join(' e ')}`, `${quantas} perícias`],
});

const CLASSES: Opcao[] = [
  classe('barbaro', 'Bárbaro', 'Guerreiro movido pela fúria, aguenta golpes que derrubariam outros.', 12, ['FOR', 'CON'], 2,
    ['Lidar com Animais', 'Atletismo', 'Intimidação', 'Natureza', 'Percepção', 'Sobrevivência'], 'FOR'),
  classe('bardo', 'Bardo', 'Inspira os aliados e faz magia com música e palavras.', 8, ['DES', 'CAR'], 3, null, 'CAR'),
  classe('clerigo', 'Clérigo', 'Canaliza o poder de um deus para curar e proteger.', 8, ['SAB', 'CAR'], 2,
    ['História', 'Intuição', 'Medicina', 'Persuasão', 'Religião'], 'SAB'),
  classe('druida', 'Druida', 'Guardião da natureza que muda de forma.', 8, ['INT', 'SAB'], 2,
    ['Arcanismo', 'Lidar com Animais', 'Intuição', 'Medicina', 'Natureza', 'Percepção', 'Religião', 'Sobrevivência'], 'SAB'),
  classe('guerreiro', 'Guerreiro', 'Mestre das armas e das armaduras, versátil em combate.', 10, ['FOR', 'CON'], 2,
    ['Acrobacia', 'Lidar com Animais', 'Atletismo', 'História', 'Intuição', 'Intimidação', 'Persuasão', 'Percepção', 'Sobrevivência'], 'FOR ou DES'),
  classe('monge', 'Monge', 'Luta de mãos nuas com disciplina e energia interior.', 8, ['FOR', 'DES'], 2,
    ['Acrobacia', 'Atletismo', 'História', 'Intuição', 'Religião', 'Furtividade'], 'DES e SAB'),
  classe('paladino', 'Paladino', 'Cavaleiro sagrado ligado a um juramento.', 10, ['SAB', 'CAR'], 2,
    ['Atletismo', 'Intuição', 'Intimidação', 'Medicina', 'Persuasão', 'Religião'], 'FOR e CAR'),
  classe('patrulheiro', 'Patrulheiro', 'Caçador e batedor das terras selvagens.', 10, ['FOR', 'DES'], 3,
    ['Lidar com Animais', 'Atletismo', 'Intuição', 'Investigação', 'Natureza', 'Percepção', 'Furtividade', 'Sobrevivência'], 'DES e SAB'),
  classe('ladino', 'Ladino', 'Especialista em furtividade, armadilhas e golpes precisos.', 8, ['DES', 'INT'], 4,
    ['Acrobacia', 'Atletismo', 'Enganação', 'Intuição', 'Intimidação', 'Investigação', 'Percepção', 'Persuasão', 'Prestidigitação', 'Furtividade'], 'DES'),
  classe('feiticeiro', 'Feiticeiro', 'Tem magia no sangue e molda-a à vontade.', 6, ['CON', 'CAR'], 2,
    ['Arcanismo', 'Enganação', 'Intuição', 'Intimidação', 'Persuasão', 'Religião'], 'CAR'),
  classe('bruxo', 'Bruxo', 'Recebe poder de um patrono de outro mundo.', 8, ['SAB', 'CAR'], 2,
    ['Arcanismo', 'Enganação', 'História', 'Intimidação', 'Investigação', 'Natureza', 'Religião'], 'CAR'),
  classe('mago', 'Mago', 'Estuda magia em livros e prepara feitiços.', 6, ['INT', 'SAB'], 2,
    ['Arcanismo', 'História', 'Intuição', 'Investigação', 'Medicina', 'Natureza', 'Religião'], 'INT'),
];

export const DND5E: Sistema = {
  id: 'dnd5e',
  nome: 'D&D 5e',
  descricao: 'Fantasia · sistema popular',
  edicao: '2024 (SRD 5.2)',
  licenca: {
    tipo: 'aberta',
    texto: 'Inclui material do System Reference Document 5.2 (SRD 5.2) da Wizards of the Coast LLC, disponível em dndbeyond.com/srd, sob a licença Creative Commons Atribuição 4.0 Internacional. Dungeons & Dragons é marca da Wizards of the Coast; a Alethea não é afiliada.',
  },
  dadoBase: 'd20',
  resolucao: {
    modo: 'd20',
    resumo: 'Lança 1d20, soma o modificador do atributo e a proficiência se fores treinado. Iguala ou supera a Classe de Dificuldade (CD).',
  },
  atributos: [
    { id: 'FOR', nome: 'Força', descricao: 'Potência física: levantar, empurrar e golpear.' },
    { id: 'DES', nome: 'Destreza', descricao: 'Agilidade, reflexos e pontaria.' },
    { id: 'CON', nome: 'Constituição', descricao: 'Saúde e resistência; dá mais PV.' },
    { id: 'INT', nome: 'Inteligência', descricao: 'Raciocínio, memória e estudo.' },
    { id: 'SAB', nome: 'Sabedoria', descricao: 'Perceção, intuição e força de vontade.' },
    { id: 'CAR', nome: 'Carisma', descricao: 'Presença, confiança e capacidade de influenciar.' },
  ],
  geracao: 'Distribui 15, 14, 13, 12, 10 e 8 pelos atributos (ou compra com 27 pontos, ou lança 4d6 e tira o menor). Depois, o antecedente dá +2 e +1 (ou +1 a três atributos). Máximo 20.',
  pericias: PERICIAS,
  escolhas: [
    { id: 'especie', titulo: 'Espécie', ajuda: 'O povo de onde vens. Dá deslocamento, sentidos e traços especiais.', opcoes: ESPECIES },
    { id: 'antecedente', titulo: 'Antecedente', ajuda: 'A tua vida antes da aventura. Sobe atributos, dá duas perícias e um talento de origem.', opcoes: ANTECEDENTES },
    { id: 'classe', titulo: 'Classe', ajuda: 'O que fazes na aventura. Define o dado de vida, as salvaguardas e mais perícias.', opcoes: CLASSES },
  ],
  recursos: [
    { chave: 'pv', nome: 'Pontos de Vida', descricao: 'Ao nível 1: o máximo do dado de vida + modificador de CON. A 0 cais inconsciente.' },
    { chave: 'dv', nome: 'Dados de Vida', descricao: 'Um por nível; gastam-se num descanso curto para recuperar PV.' },
  ],
  niveis: 'Do nível 1 ao 20. A proficiência começa em +2 e sobe a cada quatro níveis.',
  guia: {
    resumo: 'Aventureiros exploram masmorras, enfrentam monstros e mudam o destino de reinos de fantasia. Combate tático, magia e muita improvisação.',
    comoJogar: [
      'Diz o que a tua personagem quer fazer; o mestre decide se é preciso lançar.',
      'Lança 1d20 e soma o modificador do atributo: (pontuação − 10) ÷ 2, arredondado para baixo.',
      'Se fores treinado na perícia, soma também a proficiência (+2 ao nível 1).',
      'Com vantagem lanças 2d20 e ficas com o maior; com desvantagem, com o menor.',
      'Iguala ou supera a CD para conseguir. Nos ataques, a CD é a Classe de Armadura do alvo.',
    ],
    mestre: [
      'Prepara um encontro de cada pilar: combate, exploração e interação.',
      'Usa a tabela de CD: não peças testes quando falhar não tem consequências.',
      'Dá vantagem por boas ideias e desvantagem por más condições.',
      'Tem à mão as fichas dos monstros e a iniciativa de cada um.',
    ],
    jogadores: [
      'Escolhe classe, espécie e antecedente; distribui os atributos.',
      'Anota as salvaguardas e as perícias com proficiência.',
      'Calcula a CA, os PV e a iniciativa (modificador de DES).',
      'Se tiveres magia, escolhe os truques e feitiços preparados.',
    ],
    sessaoZero: [
      'Combinar o nível inicial (normalmente 1 ou 3) e como se geram os atributos.',
      'Decidir que livros e opções são permitidos além das regras base.',
      'Explicar por que razão o grupo está junto.',
      'Combinar o tom: heroico, sombrio ou cómico.',
    ],
  },
  referencias: [
    {
      titulo: 'Classes de Dificuldade (CD)',
      linhas: [
        { rotulo: 'Muito fácil', valor: '5' }, { rotulo: 'Fácil', valor: '10' }, { rotulo: 'Média', valor: '15' },
        { rotulo: 'Difícil', valor: '20' }, { rotulo: 'Muito difícil', valor: '25' }, { rotulo: 'Quase impossível', valor: '30' },
      ],
    },
    {
      titulo: 'Modificadores',
      linhas: [
        { rotulo: '8–9', valor: '−1' }, { rotulo: '10–11', valor: '+0' }, { rotulo: '12–13', valor: '+1' },
        { rotulo: '14–15', valor: '+2' }, { rotulo: '16–17', valor: '+3' }, { rotulo: '18–19', valor: '+4' }, { rotulo: '20', valor: '+5' },
      ],
    },
    {
      titulo: 'Proficiência por nível',
      linhas: [
        { rotulo: '1–4', valor: '+2' }, { rotulo: '5–8', valor: '+3' }, { rotulo: '9–12', valor: '+4' },
        { rotulo: '13–16', valor: '+5' }, { rotulo: '17–20', valor: '+6' },
      ],
    },
  ],
  assistente: true,
};
