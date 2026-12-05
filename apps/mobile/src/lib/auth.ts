import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { api, setTokenProvider } from './api';

export type User = { id: string; username: string; email: string };
type AuthResponse = { user: User; accessToken: string };

const KEY = 'alethea.session';

// No web (vista TV) não há SecureStore: guarda-se só em memória.
const storage = {
  get: () => (Platform.OS === 'web' ? Promise.resolve(null) : SecureStore.getItemAsync(KEY)),
  set: (v: string) => (Platform.OS === 'web' ? Promise.resolve() : SecureStore.setItemAsync(KEY, v)),
  clear: () => (Platform.OS === 'web' ? Promise.resolve() : SecureStore.deleteItemAsync(KEY)),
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

export const useAuth = create<AuthState>((set) => {
  /** Guarda a sessão devolvida pelo Auth (login ou registo). */
  const entrar = async (res: AuthResponse) => {
    await storage.set(JSON.stringify({ user: res.user, token: res.accessToken }));
    set({ user: res.user, token: res.accessToken });
  };
  return {
    user: null,
    token: null,
    ready: false,
    restore: async () => {
      const raw = await storage.get();
      if (raw) {
        const { user, token } = JSON.parse(raw) as { user: User; token: string };
        set({ user, token });
      }
      set({ ready: true });
    },
    login: async (email, password) => entrar(await api<AuthResponse>('/auth/login', { method: 'POST', json: { email, password } })),
    register: async (username, email, password) => entrar(await api<AuthResponse>('/auth/register', { method: 'POST', json: { username, email, password } })),
    logout: async () => {
      await storage.clear();
      set({ user: null, token: null });
    },
  };
});

setTokenProvider(() => useAuth.getState().token);
