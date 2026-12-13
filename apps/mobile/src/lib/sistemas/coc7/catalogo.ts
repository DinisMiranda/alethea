import type { Opcao, Pericia, Sistema } from '../tipos';

/**
 * Call of Cthulhu, 7.ª edição. Sistema proprietário (Chaosium): só nomes, números e resumos nossos. Sem assistente.
 * Na ficha: as características guardam a percentagem (15 a 90) e o bónus de cada perícia guarda a percentagem dela.
 * O serviço Dados lança 1d100 contra a perícia (ou a característica, sem perícia). A percentagem base vem na descrição.
 */

const p = (nome: string, atributo: string, base: string, descricao: string): Pericia => ({ nome, atributo, descricao: `${descricao} Base ${base}.` });

const PERICIAS: Pericia[] = [
  p('Antropologia', 'INT', '1 %', 'Culturas e costumes.'),
  p('Arqueologia', 'EDU', '1 %', 'Ruínas, artefactos e datações.'),
  p('Arte/Ofício', 'DES', '5 %', 'Uma arte ou ofício à escolha.'),
  p('Avaliação', 'EDU', '5 %', 'Estimar o valor das coisas.'),
  p('Charme', 'APA', '15 %', 'Seduzir e cair nas boas graças.'),
  p('Contabilidade', 'EDU', '5 %', 'Livros de contas e fraudes.'),
  p('Crédito', 'EDU', '0 %', 'Riqueza e estatuto social.'),
  p('Direito', 'EDU', '5 %', 'Leis e procedimentos legais.'),
  p('Disfarce', 'APA', '5 %', 'Passar por outra pessoa.'),
  p('Esconder-se', 'DES', '20 %', 'Furtividade e movimento silencioso.'),
  p('Esquivar', 'DES', 'metade da DES', 'Escapar a golpes e perigos.'),
  p('Escutar', 'INT', '20 %', 'Ouvir e reparar em sons.'),
  p('Eletricidade', 'EDU', '10 %', 'Reparar e entender circuitos.'),
  p('Encontrar', 'INT', '25 %', 'Ver detalhes, pistas e esconderijos.'),
  p('Intimidar', 'POD', '15 %', 'Ameaçar e assustar.'),
  p('Lábia', 'APA', '5 %', 'Enganar e convencer depressa.'),
  p('Lutar (Briga)', 'FOR', '25 %', 'Combate corpo a corpo.'),
  p('Armas de Fogo (Pistola)', 'DES', '20 %', 'Disparar armas curtas.'),
  p('Armas de Fogo (Espingarda)', 'DES', '25 %', 'Disparar armas longas.'),
  p('Medicina', 'EDU', '1 %', 'Tratamento médico a sério.'),
  p('Mecânica', 'EDU', '10 %', 'Reparar máquinas.'),
  p('Mitos de Cthulhu', 'INT', '0 %', 'O que a humanidade não devia saber. Sobe e tira Sanidade máxima.'),
  p('Natação', 'FOR', '20 %', 'Nadar e não se afogar.'),
  p('Navegação', 'INT', '10 %', 'Orientar-se por mapas e estrelas.'),
  p('Ocultismo', 'EDU', '5 %', 'Esoterismo, magia popular e sociedades secretas.'),
  p('Persuasão', 'APA', '10 %', 'Convencer com tempo e argumentos.'),
  p('Pesquisa em Biblioteca', 'EDU', '20 %', 'Encontrar informação em arquivos.'),
  p('Primeiros Socorros', 'EDU', '30 %', 'Estancar feridas e reanimar.'),
  p('Psicologia', 'INT', '10 %', 'Ler as pessoas e as suas mentiras.'),
  p('Psicanálise', 'EDU', '1 %', 'Tratar traumas e recuperar Sanidade.'),
  p('Saltar', 'FOR', '20 %', 'Saltos e quedas controladas.'),
  p('Trepar', 'FOR', '20 %', 'Escalar muros, árvores e cordas.'),
  p('Conduzir Automóvel', 'DES', '20 %', 'Conduzir em situações difíceis.'),
  p('Abrir Fechaduras', 'DES', '1 %', 'Fechaduras e cofres.'),
  p('Prestidigitação', 'DES', '10 %', 'Mãos rápidas e truques.'),
  p('Rastrear', 'INT', '10 %', 'Seguir pegadas e trilhos.'),
  p('Língua Materna', 'EDU', 'EDU', 'Ler e escrever a própria língua.'),
  p('Outra Língua', 'EDU', '1 %', 'Uma língua estrangeira.'),
  p('Ciência', 'EDU', '1 %', 'Uma ciência à escolha.'),
  p('Mundo Natural', 'EDU', '10 %', 'Animais, plantas e natureza.'),
  p('Lançar', 'DES', '20 %', 'Atirar objetos com pontaria.'),
];

const ocupacao = (id: string, nome: string, pontos: string, descricao: string): Opcao => ({ id, nome, descricao, detalhes: [`Pontos: ${pontos}`] });
const OCUPACOES: Opcao[] = [
  ocupacao('antiquario', 'Antiquário', 'EDU × 4', 'Negoceia e estuda objetos antigos.'),
  ocupacao('artista', 'Artista', 'EDU × 2 + (DES ou POD) × 2', 'Pinta, esculpe ou cria.'),
  ocupacao('detetive', 'Detetive particular', 'EDU × 2 + (DES ou FOR) × 2', 'Investiga a troco de dinheiro.'),
  ocupacao('diletante', 'Diletante', 'EDU × 2 + APA × 2', 'Rico e ocioso, com tempo para mistérios.'),
  ocupacao('escritor', 'Escritor', 'EDU × 4', 'Romancista, poeta ou ensaísta.'),
  ocupacao('jornalista', 'Jornalista', 'EDU × 4', 'Persegue histórias para o jornal.'),
  ocupacao('medico', 'Médico', 'EDU × 4', 'Cuida dos doentes e conhece o corpo.'),
  ocupacao('policia', 'Polícia', 'EDU × 2 + (DES ou FOR) × 2', 'Agente da lei.'),
  ocupacao('professor', 'Professor universitário', 'EDU × 4', 'Académico com acesso a bibliotecas.'),
  ocupacao('advogado', 'Advogado', 'EDU × 4', 'Conhece as leis e quem as dobra.'),
  ocupacao('bibliotecario', 'Bibliotecário', 'EDU × 4', 'Guardião de livros e arquivos.'),
  ocupacao('soldado', 'Soldado', 'EDU × 2 + (DES ou FOR) × 2', 'Veterano de guerra.'),
  ocupacao('criminoso', 'Criminoso', 'EDU × 2 + (DES ou FOR) × 2', 'Vive à margem da lei.'),
  ocupacao('padre', 'Membro do clero', 'EDU × 4', 'Padre, pastor ou rabino.'),
];

export const COC7: Sistema = {
  id: 'coc7',
  nome: 'Call of Cthulhu 7e',
  descricao: 'Investigação · horror',
  edicao: '7.ª edição',
  licenca: {
    tipo: 'proprietaria',
    texto: 'Call of Cthulhu é marca da Chaosium Inc. A Alethea só guarda nomes, números e resumos próprios; para as regras completas, usa o livro do Guardião ou o do Investigador.',
  },
  dadoBase: 'd100',
  resolucao: {
    modo: 'd100',
    resumo: 'Lança 1d100 e tenta tirar igual ou abaixo da perícia. Metade é um sucesso difícil, um quinto é extremo. 01 é crítico; 100 (ou 96+ com perícia abaixo de 50) é desastre.',
  },
  atributos: [
    { id: 'FOR', nome: 'Força', descricao: 'Músculo e potência física.' },
    { id: 'CON', nome: 'Constituição', descricao: 'Saúde e resistência.' },
    { id: 'TAM', nome: 'Tamanho', descricao: 'Altura e massa.' },
    { id: 'DES', nome: 'Destreza', descricao: 'Agilidade e rapidez.' },
    { id: 'APA', nome: 'Aparência', descricao: 'Atração e simpatia.' },
    { id: 'INT', nome: 'Inteligência', descricao: 'Raciocínio e intuição. Pontos de interesse: INT × 2.' },
    { id: 'POD', nome: 'Poder', descricao: 'Força de vontade e magia. Define a Sanidade inicial.' },
    { id: 'EDU', nome: 'Educação', descricao: 'Conhecimento formal. Define muitos pontos de ocupação.' },
  ],
  geracao: 'FOR, CON, DES, APA e POD: 3d6 × 5. TAM, INT e EDU: (2d6 + 6) × 5. Sorte: 3d6 × 5. A idade ajusta alguns valores.',
  pericias: PERICIAS,
  escolhas: [
    { id: 'ocupacao', titulo: 'Ocupação', ajuda: 'A profissão do investigador. Dá os pontos de perícia da ocupação e o Crédito.', opcoes: OCUPACOES },
  ],
  recursos: [
    { chave: 'pv', nome: 'Pontos de Vida', descricao: '(CON + TAM) ÷ 10.' },
    { chave: 'pm', nome: 'Pontos de Magia', descricao: 'POD ÷ 5.' },
    { chave: 'san', nome: 'Sanidade', descricao: 'Começa igual ao POD. Perder 5 de uma vez pode trazer loucura temporária.' },
    { chave: 'sorte', nome: 'Sorte', descricao: '3d6 × 5. Gasta-se para melhorar um resultado.' },
  ],
  niveis: 'Não há níveis: as perícias usadas com sucesso podem melhorar no fim de cada sessão.',
  guia: {
    resumo: 'Investigadores comuns descobrem horrores cósmicos que a humanidade não devia conhecer. Ganhar raramente é vencer: é sobreviver com a mente intacta.',
    comoJogar: [
      'O Guardião diz que perícia usar e se a dificuldade é normal, difícil ou extrema.',
      'Lança 1d100 (dois d10: dezenas e unidades) e tenta tirar igual ou abaixo da perícia.',
      'Um sucesso difícil é até metade da perícia; um extremo é até um quinto.',
      'Dados de bónus (ou de penalização) acrescentam um d10 de dezenas e fica-se com o melhor (ou o pior).',
      'Falhaste? Podes forçar o teste uma vez, mas uma nova falha traz consequências graves.',
    ],
    mestre: [
      'Prepara o mistério ao contrário: o que aconteceu, depois as pistas que restam.',
      'Usa testes de Sanidade com a perda escrita como sucesso/falha (ex.: 1/1d6).',
      'Deixa os investigadores fugir: o combate é quase sempre má ideia.',
      'Tem as pistas essenciais disponíveis sem depender de um só teste.',
    ],
    jogadores: [
      'Gera as características e escolhe a ocupação.',
      'Distribui os pontos de ocupação (pela fórmula) e os de interesse pessoal (INT × 2).',
      'Calcula PV, PM, Sanidade, Sorte, bónus de dano e corpo.',
      'Escreve o passado: crenças, pessoas e lugares importantes.',
    ],
    sessaoZero: [
      'Combinar a época (anos 20, atualidade) e o local.',
      'Combinar o nível de horror e os temas a evitar.',
      'Ligar os investigadores: um amigo comum, uma carta, um herdeiro.',
      'Explicar que as personagens podem morrer ou enlouquecer.',
    ],
  },
  referencias: [
    {
      titulo: 'Graus de sucesso',
      linhas: [
        { rotulo: 'Crítico', valor: '01' }, { rotulo: 'Extremo', valor: '≤ ⅕ da perícia' }, { rotulo: 'Difícil', valor: '≤ ½ da perícia' },
        { rotulo: 'Normal', valor: '≤ perícia' }, { rotulo: 'Desastre', valor: '100 (96+ se < 50)' },
      ],
    },
    {
      titulo: 'Sanidade',
      linhas: [
        { rotulo: 'Perda de 5+ de uma vez', valor: 'teste de INT: loucura temporária' },
        { rotulo: 'Perda de ⅕ num dia', valor: 'loucura indefinida' },
      ],
    },
  ],
  assistente: false,
};
