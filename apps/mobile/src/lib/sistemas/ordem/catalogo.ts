import type { Opcao, Pericia, Sistema } from '../tipos';

/**
 * Ordem Paranormal RPG (livro base). Sistema proprietário: aqui ficam só nomes, números e resumos
 * escritos por nós. Os números seguem o livro base e devem ser confirmados com ele (ver regras.test.ts).
 */

const PERICIAS: Pericia[] = [
  { nome: 'Acrobacia', atributo: 'AGI', descricao: 'Equilíbrio, saltos e quedas sem te magoares.' },
  { nome: 'Adestramento', atributo: 'PRE', descricao: 'Lidar com animais e acalmá-los.' },
  { nome: 'Artes', atributo: 'PRE', descricao: 'Atuar, tocar, pintar ou impressionar com arte.' },
  { nome: 'Atletismo', atributo: 'FOR', descricao: 'Correr, escalar, nadar e empurrar.' },
  { nome: 'Atualidades', atributo: 'INT', descricao: 'Saber o que se passa no mundo e na cultura.' },
  { nome: 'Ciências', atributo: 'INT', descricao: 'Química, física, biologia e afins.' },
  { nome: 'Crime', atributo: 'AGI', descricao: 'Abrir fechaduras, roubar e sabotar.' },
  { nome: 'Diplomacia', atributo: 'PRE', descricao: 'Convencer e negociar com boas maneiras.' },
  { nome: 'Enganação', atributo: 'PRE', descricao: 'Mentir, disfarçar e fingir.' },
  { nome: 'Fortitude', atributo: 'VIG', descricao: 'Aguentar venenos, doenças e cansaço.' },
  { nome: 'Furtividade', atributo: 'AGI', descricao: 'Passar despercebido e esconder-se.' },
  { nome: 'Iniciativa', atributo: 'AGI', descricao: 'Reagir primeiro quando a ação começa.' },
  { nome: 'Intimidação', atributo: 'PRE', descricao: 'Assustar e impor a tua vontade.' },
  { nome: 'Intuição', atributo: 'PRE', descricao: 'Perceber intenções e mentiras.' },
  { nome: 'Investigação', atributo: 'INT', descricao: 'Procurar pistas e ligar os pontos.' },
  { nome: 'Luta', atributo: 'FOR', descricao: 'Ataques corpo a corpo.' },
  { nome: 'Medicina', atributo: 'INT', descricao: 'Primeiros socorros e tratar ferimentos.' },
  { nome: 'Ocultismo', atributo: 'INT', descricao: 'Saber sobre o paranormal e os rituais.' },
  { nome: 'Percepção', atributo: 'PRE', descricao: 'Ver, ouvir e notar o que está fora do lugar.' },
  { nome: 'Pilotagem', atributo: 'AGI', descricao: 'Conduzir veículos em situações difíceis.' },
  { nome: 'Pontaria', atributo: 'AGI', descricao: 'Ataques à distância.' },
  { nome: 'Profissão', atributo: 'INT', descricao: 'Um ofício que conheces bem.' },
  { nome: 'Reflexos', atributo: 'AGI', descricao: 'Esquivar-te de perigos súbitos.' },
  { nome: 'Religião', atributo: 'PRE', descricao: 'Crenças, rituais religiosos e fé.' },
  { nome: 'Sobrevivência', atributo: 'INT', descricao: 'Orientar-te e viver ao ar livre.' },
  { nome: 'Tática', atributo: 'INT', descricao: 'Planear e ler um combate.' },
  { nome: 'Tecnologia', atributo: 'INT', descricao: 'Computadores, redes e eletrónica.' },
  { nome: 'Vontade', atributo: 'PRE', descricao: 'Resistir ao medo e ao controlo da mente.' },
];

/** Cada origem dá duas perícias treinadas e um poder (anotado à mão na ficha). */
const origem = (id: string, nome: string, descricao: string, pericias: string[]): Opcao =>
  ({ id, nome, descricao, pericias, ...(pericias.length ? { detalhes: [pericias.join(' e ')] } : {}) });

const ORIGENS: Opcao[] = [
  origem('academico', 'Acadêmico', 'Viveste entre livros e laboratórios.', ['Ciências', 'Investigação']),
  origem('agente-de-saude', 'Agente de Saúde', 'Cuidaste de feridos antes de veres o paranormal.', ['Intuição', 'Medicina']),
  origem('amnesico', 'Amnésico', 'Não te lembras de quem eras; o mestre escolhe as perícias.', []),
  origem('artista', 'Artista', 'Vives do palco, da tela ou da música.', ['Artes', 'Enganação']),
  origem('atleta', 'Atleta', 'O teu corpo é a tua ferramenta.', ['Acrobacia', 'Atletismo']),
  origem('chef', 'Chef', 'Cozinhas como ninguém, mesmo sob pressão.', ['Fortitude', 'Profissão']),
  origem('criminoso', 'Criminoso', 'Conheces bem o outro lado da lei.', ['Crime', 'Furtividade']),
  origem('cultista-arrependido', 'Cultista Arrependido', 'Já serviste o Outro Lado e saíste.', ['Ocultismo', 'Religião']),
  origem('desgarrado', 'Desgarrado', 'Viveste à margem, sem casa fixa.', ['Fortitude', 'Sobrevivência']),
  origem('engenheiro', 'Engenheiro', 'Constróis e reparas máquinas.', ['Profissão', 'Tecnologia']),
  origem('executivo', 'Executivo', 'Reuniões, contratos e poder.', ['Diplomacia', 'Profissão']),
  origem('investigador', 'Investigador', 'Fazias perguntas por profissão.', ['Investigação', 'Percepção']),
  origem('lutador', 'Lutador', 'Treinaste para o combate de perto.', ['Luta', 'Reflexos']),
  origem('magnata', 'Magnata', 'Tens dinheiro e o que ele compra.', ['Diplomacia', 'Pilotagem']),
  origem('mercenario', 'Mercenário', 'Combates por quem paga melhor.', ['Iniciativa', 'Intimidação']),
  origem('militar', 'Militar', 'Serviste nas forças armadas.', ['Pontaria', 'Tática']),
  origem('operario', 'Operário', 'Trabalho duro e pés no chão.', ['Fortitude', 'Profissão']),
  origem('policial', 'Policial', 'Patrulhaste as ruas.', ['Percepção', 'Pontaria']),
  origem('religioso', 'Religioso', 'A fé guia os teus passos.', ['Religião', 'Vontade']),
  origem('servidor-publico', 'Servidor Público', 'Conheces a máquina do Estado.', ['Intuição', 'Vontade']),
  origem('teorico-da-conspiracao', 'Teórico da Conspiração', 'Sempre soubeste que havia algo escondido.', ['Investigação', 'Ocultismo']),
  origem('ti', 'T.I.', 'Resolves tudo com um computador.', ['Investigação', 'Tecnologia']),
  origem('trabalhador-rural', 'Trabalhador Rural', 'Cresceste no campo, com os animais.', ['Adestramento', 'Sobrevivência']),
  origem('trambiqueiro', 'Trambiqueiro', 'Vives de esquemas e lábia.', ['Crime', 'Enganação']),
  origem('universitario', 'Universitário', 'Ainda a estudar, curioso por tudo.', ['Atualidades', 'Investigação']),
  origem('vitima', 'Vítima', 'Sobreviveste a um encontro com o paranormal.', ['Reflexos', 'Vontade']),
];

/** Classes no NEX 5 %. As fórmulas estão em regras.ts (recursosIniciais). */
const CLASSES: Opcao[] = [
  {
    id: 'combatente', nome: 'Combatente', descricao: 'Linha da frente: armas, resistência e proteger o grupo.',
    detalhes: ['PV 20 + VIG · PE 2 + PRE · SAN 12', 'Luta ou Pontaria; Fortitude ou Reflexos', '+ 1 + INT perícias à escolha'],
  },
  {
    id: 'especialista', nome: 'Especialista', descricao: 'Perícia e engenho: resolve problemas que as armas não resolvem.',
    detalhes: ['PV 16 + VIG · PE 3 + PRE · SAN 16', '7 + INT perícias à escolha'],
  },
  {
    id: 'ocultista', nome: 'Ocultista', descricao: 'Estuda o Outro Lado e usa rituais, a um preço.',
    detalhes: ['PV 12 + VIG · PE 4 + PRE · SAN 20', 'Ocultismo e Vontade', '+ 3 + INT perícias à escolha'],
  },
];

export const ORDEM: Sistema = {
  id: 'ordem',
  nome: 'Ordem Paranormal',
  descricao: 'Investigação · paranormal',
  edicao: 'Livro base',
  licenca: {
    tipo: 'proprietaria',
    texto: 'Ordem Paranormal é marca dos seus autores. A Alethea só guarda nomes, números e resumos próprios; para as regras completas, usa o livro base.',
  },
  dadoBase: 'd20',
  resolucao: {
    modo: 'ordem',
    resumo: 'Lança tantos d20 quanto o atributo, fica com o maior e soma o bónus da perícia. Iguala ou supera a dificuldade (DT).',
  },
  atributos: [
    { id: 'AGI', nome: 'Agilidade', descricao: 'Coordenação, reflexos e destreza.' },
    { id: 'FOR', nome: 'Força', descricao: 'Potência física e músculo.' },
    { id: 'INT', nome: 'Intelecto', descricao: 'Raciocínio, memória e conhecimento.' },
    { id: 'PRE', nome: 'Presença', descricao: 'Força de vontade, carisma e intuição.' },
    { id: 'VIG', nome: 'Vigor', descricao: 'Saúde, resistência e fôlego.' },
  ],
  geracao: 'Todos os atributos começam em 1. Tens 4 pontos para subir (máximo 3 na criação). Podes baixar um atributo para 0 e ganhar mais 1 ponto.',
  pericias: PERICIAS,
  escolhas: [
    { id: 'origem', titulo: 'Origem', ajuda: 'Quem eras antes do paranormal. Dá duas perícias treinadas e um poder (anota-o na ficha).', opcoes: ORIGENS },
    { id: 'classe', titulo: 'Classe', ajuda: 'O teu papel na Ordem. Define os PV, PE e SAN e mais perícias treinadas.', opcoes: CLASSES },
  ],
  recursos: [
    { chave: 'pv', nome: 'Pontos de Vida', descricao: 'A 0 ficas a morrer.' },
    { chave: 'pe', nome: 'Pontos de Esforço', descricao: 'Gastam-se em habilidades e rituais.' },
    { chave: 'san', nome: 'Sanidade', descricao: 'Desce perante o paranormal; a 0 enlouqueces.' },
  ],
  niveis: 'A progressão mede-se em NEX (Exposição Paranormal), de 5 % a 99 %. Começa-se no NEX 5 %.',
  guia: {
    resumo: 'Agentes da Ordem investigam e enfrentam criaturas do Outro Lado, num Brasil dos dias de hoje. O medo e a sanidade contam tanto como as armas.',
    comoJogar: [
      'O mestre diz a dificuldade (DT) e que perícia usar.',
      'Lança tantos d20 quanto o valor do atributo da perícia e fica com o maior.',
      'Com o atributo a 0, lança 2d20 e fica com o menor.',
      'Soma o bónus da perícia (treinado +5, veterano +10, expert +15). Se igualares ou superares a DT, consegues.',
    ],
    mestre: [
      'Prepara um mistério com três pistas para cada conclusão importante.',
      'Descreve o paranormal aos poucos: o medo vem do que ainda não se viu.',
      'Pede testes de Sanidade quando o grupo vê algo do Outro Lado.',
      'Tem à mão as fichas das criaturas e as DT da investigação.',
    ],
    jogadores: [
      'Cria a personagem: atributos, origem, classe e perícias.',
      'Pensa em porque é que a tua personagem entrou na Ordem.',
      'Anota o poder da origem e o equipamento inicial que o mestre permitir.',
      'Gere bem os PE: são o combustível das habilidades e dos rituais.',
    ],
    sessaoZero: [
      'Combinar o NEX inicial (normalmente 5 %).',
      'Decidir se a Ordem já conhece o grupo ou se é o primeiro caso.',
      'Combinar o tom do horror: sangue e violência explícitos ou sugeridos.',
      'Escolher o equipamento inicial e a patente.',
    ],
  },
  referencias: [
    {
      titulo: 'Dificuldades (DT)',
      linhas: [
        { rotulo: 'Fácil', valor: '5' }, { rotulo: 'Média', valor: '10' }, { rotulo: 'Difícil', valor: '15' },
        { rotulo: 'Desafiadora', valor: '20' }, { rotulo: 'Formidável', valor: '25' }, { rotulo: 'Heroica', valor: '30' },
      ],
    },
    {
      titulo: 'Graus de treino',
      linhas: [{ rotulo: 'Treinado', valor: '+5' }, { rotulo: 'Veterano', valor: '+10' }, { rotulo: 'Expert', valor: '+15' }],
    },
  ],
  assistente: true,
};
