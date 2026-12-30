import { Platform } from 'react-native';
import { create } from 'zustand';
import { api, setTokenProvider, setUnauthorizedHandler } from './api';
import { definirLembretes } from './notificacoesLocais';
import { abrirCache, apagarCache } from './offline/cache';
import { useOffline } from './offline/store';
import { storage as local } from './storage';

export type User = { id: string; username: string; email: string };
type AuthResponse = { user: User; accessToken: string };

const KEY = 'alethea.session';

const storage = {
  get: () => local.get(KEY, { sessao: true }),
  set: (v: string) => local.set(KEY, v, { sessao: true }),
  clear: () => local.remove(KEY, { sessao: true }),
};

type AuthState = {
  user: User | null;
  token: string | null;
  ready: boolean;
  restore: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

/** Abre o que está guardado no aparelho para esta conta, antes de mostrar a app. */
const abrirGuardado = (userId: string) => Promise.all([abrirCache(userId), useOffline.getState().abrir(userId)]);

export const useAuth = create<AuthState>((set) => {
  /** Guarda a sessão devolvida pelo Auth (login ou registo). */
  const entrar = async (res: AuthResponse) => {
    await storage.set(JSON.stringify({ user: res.user, token: res.accessToken }));
    await abrirGuardado(res.user.id);
    set({ user: res.user, token: res.accessToken });
  };
  return {
    user: null,
    token: null,
    ready: false,
    restore: async () => {
      // Na web, versões anteriores guardavam a sessão no localStorage: apaga-a para não ficar um token esquecido.
      // (No telemóvel a mesma chave é a sessão verdadeira no SecureStore, por isso só na web.)
      if (Platform.OS === 'web') await local.remove(KEY);
      const raw = await storage.get().catch(() => null);
      if (raw) {
        try {
          const { user, token } = JSON.parse(raw) as { user: User; token: string };
          await abrirGuardado(user.id);
          set({ user, token });
        } catch {
          await storage.clear(); // sessão guardada corrompida: começa sem sessão
        }
      }
      set({ ready: true });
    },
    login: async (email, password) => entrar(await api<AuthResponse>('/auth/login', { method: 'POST', json: { email, password } })),
    register: async (username, email, password) => entrar(await api<AuthResponse>('/auth/register', { method: 'POST', json: { username, email, password } })),
    logout: async () => {
      await storage.clear();
      set({ user: null, token: null });
      apagarCache();
      useOffline.getState().fechar();
      void definirLembretes([]);
    },
  };
});

setTokenProvider(() => useAuth.getState().token);
setUnauthorizedHandler(() => {
  void useAuth.getState().logout();
});
