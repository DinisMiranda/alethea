import { Platform, type AccessibilityState } from 'react-native';

type Estado = AccessibilityState & { /** Botão que fica premido (uma etiqueta que filtra). */ premido?: boolean };
type Aria = { 'aria-checked'?: boolean | 'mixed'; 'aria-selected'?: boolean; 'aria-expanded'?: boolean; 'aria-disabled'?: boolean; 'aria-busy'?: boolean; 'aria-pressed'?: boolean };

/**
 * O estado de um controlo para os leitores de ecrã, em props aria-*: valem no iOS e no Android e também na web,
 * onde o React Native Web ignora accessibilityState. Uso: <Pressable accessibilityRole="switch" {...estado({ checked })} />.
 */
export function estado(e: Estado | undefined, web = Platform.OS === 'web'): Aria {
  const a: Aria = {};
  if (!e) return a;
  if (e.checked !== undefined) a['aria-checked'] = e.checked;
  if (e.selected !== undefined) a['aria-selected'] = e.selected;
  if (e.expanded !== undefined) a['aria-expanded'] = e.expanded;
  if (e.disabled) a['aria-disabled'] = true;
  if (e.busy) a['aria-busy'] = true;
  // Na web, "selecionado" não existe num botão; no telemóvel não existe "premido".
  if (e.premido !== undefined) a[web ? 'aria-pressed' : 'aria-selected'] = e.premido;
  return a;
}
