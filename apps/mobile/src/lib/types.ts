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
};

export type Member = { userId: string; username: string | null; role: Role; joinedAt: string };
export type CampaignDetail = Campaign & { role: Role; members: Member[] };

export type Resource = { atual: number; maximo: number };
export type Skill = { id?: string; _id?: string; nome: string; atributo?: string; bonus: number; treinada: boolean };
export type Ritual = { id?: string; _id?: string; nome: string; circulo?: number; custo?: string; descricao?: string; formulas?: Record<string, string> };
export type Weapon = { id?: string; _id?: string; nome: string; dano?: string; critico?: string; alcance?: string; tipo?: string };

export type Character = {
  id: string;
  name: string;
  system: string;
  campaignId?: string;
  avatarUrl?: string;
  origin?: string;
  class?: string;
  level?: number;
  attributes: Record<string, number>;
  resources?: { pv?: Resource; pe?: Resource; san?: Resource };
  skills: Skill[];
  rituals: Ritual[];
  weapons: Weapon[];
};

export type Note = { id: string; title: string; body: string; campaignId: string | null; createdAt: string; updatedAt: string };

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

export type Preferences = { idioma?: 'pt-PT' | 'en'; tema?: 'claro' | 'escuro'; sistemas?: string[]; tamanhoTexto?: number };
export type Profile = { id: string; username: string; email: string; displayName: string | null; preferences: Preferences; createdAt: string };

export type Notification = { id: string; type: string; title: string; body?: string; data: { campaignId?: string; joinCode?: string }; readAt?: string | null; createdAt: string };
