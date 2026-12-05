import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';
import { themes, type ColorTokens, type ThemeName } from '@alethea/tokens';

type ThemeContextValue = {
  name: ThemeName;
  colors: ColorTokens;
  setTheme: (name: ThemeName) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

/** O tema Escuro é o padrão da Alethea (princípio "Visível à luz da vela"). */
export function AletheaThemeProvider({ children, initial = 'escuro' }: PropsWithChildren<{ initial?: ThemeName }>) {
  const [name, setTheme] = useState<ThemeName>(initial);
  const value = useMemo(() => ({ name, colors: themes[name], setTheme }), [name]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme tem de estar dentro de <AletheaThemeProvider>');
  return ctx;
}
