import { storage } from '../storage';
import { normalizarRascunho, type Rascunho } from './passos';

/** Rascunho do assistente, um por utilizador, guardado a cada mudança (SecureStore no telemóvel, localStorage na web). */
const chave = (userId: string) => `alethea.assistente.${userId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

export async function lerRascunho(userId: string): Promise<Rascunho | null> {
  try {
    const v = await storage.get(chave(userId));
    return v ? normalizarRascunho(JSON.parse(v)) : null;
  } catch {
    return null;
  }
}

export const guardarRascunho = (userId: string, r: Rascunho) => storage.set(chave(userId), JSON.stringify(r)).catch(() => undefined);
export const apagarRascunho = (userId: string) => storage.remove(chave(userId)).catch(() => undefined);
