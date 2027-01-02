/** Formas das respostas da API (ver Swagger de cada serviço). */

export type Role = 'mestre' | 'jogador';
export type HouseRule = { texto: string; ativa: boolean };

/** O que a mesa combinou na sessão zero. Só o mestre muda. */
export type SessaoZero = { feitos?: string[]; tom?: string; limites?: string; frequencia?: string; notas?: string };

export type Campaign = {
  id: string;
  name: string;
  system: string;
  description?: string | null;
  status: 'ativa' | 'pausada' | 'terminada';
  joinCode: string;
  ownerId: string;
  role?: Role;
  houseRules?: HouseRule[];
  sessaoZero?: SessaoZero;
  sessionCount?: number;
  coverUrl?: string | null;
  /** O mestre personalizou o conteúdo do sistema (GET /campaigns/:id/personalizacao). */
  personalizada?: boolean;
  /** Quando a personalização mudou pela última vez (serve de chave para a fusão). */
  personalizadaEm?: string | null;
};

/** Resposta de GET/PUT /campaigns/:id/personalizacao (o formato está em lib/sistemas/personalizacao.ts). */
export type PersonalizacaoResposta = { personalizacao: unknown; atualizadaEm: string | null };

export type Member = { userId: string; username: string | null; role: Role; joinedAt: string };
export type CampaignDetail = Campaign & { role: Role; members: Member[] };

export type Resource = { atual: number; maximo: number };
/** Em Ordem Paranormal, bonus = treino + outro (calculado no serviço). Fichas antigas não têm treino nem outro. */
export type Skill = { id?: string; _id?: string; nome: string; atributo?: string; bonus: number; treinada: boolean; treino?: number; outro?: number };
export type Ritual = { id?: string; _id?: string; nome: string; circulo?: number; custo?: string; descricao?: string; formulas?: Record<string, string> };
export type Weapon = { id?: string; _id?: string; nome: string; dano?: string; critico?: string; alcance?: string; tipo?: string };

export type Character = {
  id: string;
  ownerId?: string;
  name: string;
  system: string;
  campaignId?: string;
  avatarUrl?: string;
  descricao?: string;
  /** Privada: só vem quando a ficha é tua. */
  historia?: string;
  origin?: string;
  class?: string;
  level?: number;
  attributes: Record<string, number>;
  /** pv, pe, san (Ordem), vitalidade, vontade, fome (Vampiro), sorte (Cthulhu)… */
  resources?: Partial<Record<string, Resource>>;
  skills: Skill[];
  rituals: Ritual[];
  weapons: Weapon[];
};

/** Quem está no combate. Dos inimigos, os jogadores recebem `saude` em vez dos PV. */
export type Combatente = {
  id: string;
  characterId: string | null;
  ownerId: string | null;
  nome: string;
  iniciativa: number | null;
  pvAtual?: number | null;
  pvMaximo?: number | null;
  saude: 'ileso' | 'ferido' | 'critico' | 'caido' | null;
  condicoes: string[];
  visivel: boolean;
};

/** Combate de uma campanha, com os combatentes pela ordem dos turnos. `versao` sobe a cada escrita. */
export type Combate = {
  id: string;
  campaignId: string;
  estado: 'preparar' | 'ativo' | 'terminado';
  ronda: number;
  turno: string | null;
  versao: number;
  /** De quem o recebe; a TV vê como um jogador sem personagem. */
  papel: Role | 'tv';
  combatentes: Combatente[];
  createdAt: string;
};

/** O que o mestre deixa aparecer na TV. */
export type OpcoesTv = { iniciativa: boolean; dados: boolean; vidaInimigos: boolean };
export type MesaTv = { nome: string; sistema: string; membros: { nome: string; papel: Role }[] };
export type Tv = { id: string; campaignId: string; mesa: MesaTv; opcoes: OpcoesTv; expiraEm: string; ligadaEm: string };
/** Um lançamento da mesa, tal como chega à TV. */
export type DadoTv = { quem: string; label: string | null; expression: string; total: number; grau: string | null };

export type Note = {
  id: string;
  title: string;
  body: string;
  campaignId: string | null;
  createdAt: string;
  updatedAt: string;
  sessionId?: string | null;
  sessionTitle?: string | null;
  /** Ordem da sessão na campanha ("Sessão 3"). */
  sessionNumber?: number | null;
};

export type Presenca = 'presente' | 'ausente';
export type Session = {
  id: string; campaignId: string; title: string; scheduledAt: string; createdAt?: string;
  attendance?: { userId: string; status: Presenca }[];
  /** O que aconteceu, escrito pelo mestre para toda a mesa. */
  resumo?: string;
};

/** Diário da campanha: personagem do mestre ou lugar. Os jogadores só recebem os visíveis. */
export type Registo = { id: string; campaignId: string; tipo: 'npc' | 'local'; nome: string; descricao: string; visivel: boolean };

export type Roll = {
  id: string;
  username: string;
  label: string | null;
  expression: string;
  total: number;
  detail: {
    terms?: { expression: string; sign: number; rolls: number[]; kept: number[]; value: number }[];
    /** Testes a partir da ficha: o modo do sistema e, com dificuldade, o grau. */
    resultado?: { modo: 'd20' | 'd100' | 'pool' | 'ordem'; grau?: string; alvo?: number; natural?: number; sucessos?: number; fome?: number[] };
  };
  createdAt: string;
  /** Lançado no aparelho, sem ligação: só quem lançou o vê. */
  local?: boolean;
};

/** Fórmula guardada no serviço Dados: um nome e uma expressão por versão ("Normal", "Discente"…). */
export type Formula = { id: string; name: string; versions: Record<string, string>; characterId?: string | null };

export const itemId = (i: { id?: string; _id?: string }) => i.id ?? i._id ?? '';

/** Corpo de POST /dice/rolls: uma expressão, ou atributo (e perícia) de uma ficha. */
export type RollBody = {
  expression?: string; label?: string; characterId?: string; attribute?: string; skill?: string; campaignId?: string;
  /** Opções do teste por sistema (o serviço Dados ignora as que não se aplicam). */
  mode?: 'd20' | 'd100' | 'pool' | 'ordem'; difficulty?: number; advantage?: 'vantagem' | 'desvantagem';
  bonusDice?: number; penaltyDice?: number; hunger?: number;
};

export type Notificacoes = { sessoes: boolean; lembreteAtivo: boolean; lembrete: '1h' | '1d'; convites: boolean };
/** altoContraste é opcional: as contas mais antigas não o têm. */
export type Acessibilidade = { reduzirAnimacoes: boolean; negrito: boolean; vibrarDados: boolean; altoContraste?: boolean };

/** Junção rasa no servidor: notificacoes e acessibilidade vão sempre inteiras. */
export type Preferences = {
  idioma?: 'pt-PT' | 'en';
  tema?: 'claro' | 'escuro' | 'automatico';
  sistemas?: string[];
  tamanhoTexto?: number;
  bio?: string;
  papelMesa?: 'jogador' | 'mestre' | 'ambos';
  /** Retrato do perfil: alethea://retratos/… ou https. */
  avatar?: string | null;
  notificacoes?: Notificacoes;
  acessibilidade?: Acessibilidade;
};
export type Profile = { id: string; username: string; email: string; displayName: string | null; preferences: Preferences; createdAt: string };

export type Notification = { id: string; type: string; title: string; body?: string; data: { campaignId?: string; joinCode?: string }; readAt?: string | null; createdAt: string };
