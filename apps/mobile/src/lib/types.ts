/** Formas das respostas da API (ver Swagger de cada serviço). */

export type Role = 'mestre' | 'jogador';
export type HouseRule = { texto: string; ativa: boolean };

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
  sessionCount?: number;
  coverUrl?: string | null;
};

export type Member = { userId: string; username: string | null; role: Role; joinedAt: string };
export type CampaignDetail = Campaign & { role: Role; members: Member[] };

export type Resource = { atual: number; maximo: number };
/** Em Ordem Paranormal, bonus = treino + outro (calculado no serviço). Fichas antigas não têm treino nem outro. */
export type Skill = { id?: string; _id?: string; nome: string; atributo?: string; bonus: number; treinada: boolean; treino?: number; outro?: number };
export type Ritual = { id?: string; _id?: string; nome: string; circulo?: number; custo?: string; descricao?: string; formulas?: Record<string, string> };
export type Weapon = { id?: string; _id?: string; nome: string; dano?: string; critico?: string; alcance?: string; tipo?: string };

export type Character = {
  id: string;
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
  resources?: { pv?: Resource; pe?: Resource; san?: Resource };
  skills: Skill[];
  rituals: Ritual[];
  weapons: Weapon[];
};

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

export type Session = { id: string; campaignId: string; title: string; scheduledAt: string; createdAt?: string };

export type Roll = {
  id: string;
  username: string;
  label: string | null;
  expression: string;
  total: number;
  detail: { terms?: { expression: string; sign: number; rolls: number[]; kept: number[]; value: number }[] };
  createdAt: string;
};

export const itemId = (i: { id?: string; _id?: string }) => i.id ?? i._id ?? '';

/** Corpo de POST /dice/rolls: uma expressão, ou atributo (e perícia) de uma ficha. */
export type RollBody = { expression?: string; label?: string; characterId?: string; attribute?: string; skill?: string; campaignId?: string };

export type Notificacoes = { sessoes: boolean; lembreteAtivo: boolean; lembrete: '1h' | '1d'; convites: boolean };
export type Acessibilidade = { reduzirAnimacoes: boolean; negrito: boolean; vibrarDados: boolean };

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
