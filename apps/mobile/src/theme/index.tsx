import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { useColorScheme } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { themes, themesContraste, type ColorTokens, type ThemeName } from '@alethea/tokens';
import { escalaValida, temaEfetivo } from '@/lib/preferencias';
import { storage } from '@/lib/storage';
import type { Preferences } from '@/lib/types';

/** O que a app aplica do perfil (P12): guardado também no aparelho, para não piscar no arranque. */
export type Aparencia = {
  tema: NonNullable<Preferences['tema']>;
  escalaTexto: number;
  negrito: boolean;
  reduzirAnimacoes: boolean;
  altoContraste: boolean;
};

type ThemeContextValue = {
  name: ThemeName;
  colors: ColorTokens;
  aparencia: Aparencia;
  /** Verdadeiro se o sistema ou a preferência pedem menos movimento. */
  reduzirMovimento: boolean;
  setAparencia: (mudanca: Partial<Aparencia>) => void;
  setTheme: (name: ThemeName) => void;
};

const CHAVE = 'alethea.aparencia';
const PADRAO: Aparencia = { tema: 'escuro', escalaTexto: 1, negrito: false, reduzirAnimacoes: false, altoContraste: false };
const ThemeContext = createContext<ThemeContextValue | null>(null);

function lerGuardada(raw: string | null): Partial<Aparencia> {
  try {
    const v = raw ? JSON.parse(raw) : {};
    return typeof v === 'object' && v ? v : {};
  } catch {
    return {};
  }
}

/** O tema Escuro é o padrão da Alethea (princípio "Visível à luz da vela"). */
export function AletheaThemeProvider({ children }: PropsWithChildren) {
  const sistema = useColorScheme();
  const movimentoSistema = useReducedMotion();
  const [aparencia, setEstado] = useState<Aparencia>(PADRAO);

  useEffect(() => {
    storage.get(CHAVE).then((raw) => setEstado((a) => ({ ...a, ...lerGuardada(raw) }))).catch(() => {});
  }, []);

  const setAparencia = useCallback((mudanca: Partial<Aparencia>) => {
    setEstado((a) => {
      const nova = { ...a, ...mudanca, escalaTexto: escalaValida(mudanca.escalaTexto ?? a.escalaTexto) };
      void storage.set(CHAVE, JSON.stringify(nova));
      return nova;
    });
  }, []);

  const value = useMemo<ThemeContextValue>(() => {
    const name = temaEfetivo(aparencia.tema, sistema === 'light' || sistema === 'dark' ? sistema : null);
    return {
      name,
      colors: (aparencia.altoContraste ? themesContraste : themes)[name],
      aparencia,
      reduzirMovimento: movimentoSistema || aparencia.reduzirAnimacoes,
      setAparencia,
      setTheme: (t: ThemeName) => setAparencia({ tema: t }),
    };
  }, [aparencia, sistema, movimentoSistema, setAparencia]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Uma parte da app com aspeto próprio (a TV é sempre escura e já cresce sozinha), sem mexer nas preferências de ninguém. */
export function TemaEscuroFixo({ children }: PropsWithChildren) {
  const { reduzirMovimento } = useTheme();
  const value = useMemo<ThemeContextValue>(() => ({
    name: 'escuro', colors: themes.escuro, aparencia: PADRAO, reduzirMovimento, setAparencia: () => {}, setTheme: () => {},
  }), [reduzirMovimento]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme tem de estar dentro de <AletheaThemeProvider>');
  return ctx;
}
