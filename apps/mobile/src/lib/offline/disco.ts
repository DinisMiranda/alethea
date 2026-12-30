import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

/**
 * Dados grandes guardados no aparelho (o SecureStore de storage.ts é só para valores pequenos e secretos).
 * No browser usa-se o sessionStorage, como na sessão: num computador partilhado não fica nada depois de fechar o separador.
 */
const web = Platform.OS === 'web';
let ultima: Promise<unknown> = Promise.resolve();

/** As escritas seguem por ordem, para uma antiga nunca ficar por cima de uma recente. Sem espaço, a app continua em memória. */
const porOrdem = (f: () => unknown) => (ultima = ultima.then(f).catch(() => {}));

export const disco = {
  ler: async <T>(chave: string): Promise<T | null> => {
    try {
      const v = web ? sessionStorage.getItem(chave) : await AsyncStorage.getItem(chave);
      return v ? (JSON.parse(v) as T) : null;
    } catch {
      return null;
    }
  },
  guardar: (chave: string, valor: unknown) => {
    const texto = JSON.stringify(valor);
    return porOrdem(() => (web ? sessionStorage.setItem(chave, texto) : AsyncStorage.setItem(chave, texto)));
  },
  apagar: (chave: string) => porOrdem(() => (web ? sessionStorage.removeItem(chave) : AsyncStorage.removeItem(chave))),
};
