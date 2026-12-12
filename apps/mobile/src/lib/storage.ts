import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Armazenamento local da app: SecureStore (Keychain/Keystore) no telemóvel e no iPad; no browser,
// onde o SecureStore não existe, localStorage. A sessão usa { sessao: true }: no browser vai para o
// sessionStorage, que sobrevive a atualizar a página mas desaparece ao fechar o separador
// (importante em computadores partilhados, como o da vista TV).
const web = Platform.OS === 'web';

type Opcoes = { sessao?: boolean };

function local({ sessao }: Opcoes): Storage | null {
  try {
    if (sessao) return typeof sessionStorage === 'undefined' ? null : sessionStorage;
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null; // modo privado ou armazenamento bloqueado: fica só em memória
  }
}

export const storage = {
  get: async (chave: string, opcoes: Opcoes = {}): Promise<string | null> => {
    if (!web) return SecureStore.getItemAsync(chave);
    try {
      return local(opcoes)?.getItem(chave) ?? null;
    } catch {
      return null;
    }
  },
  set: async (chave: string, valor: string, opcoes: Opcoes = {}): Promise<void> => {
    if (!web) return SecureStore.setItemAsync(chave, valor);
    try {
      local(opcoes)?.setItem(chave, valor);
    } catch {
      // quota cheia ou bloqueado: a app continua com o valor em memória
    }
  },
  remove: async (chave: string, opcoes: Opcoes = {}): Promise<void> => {
    if (!web) return SecureStore.deleteItemAsync(chave);
    try {
      local(opcoes)?.removeItem(chave);
    } catch {
      // nada a fazer
    }
  },
};
