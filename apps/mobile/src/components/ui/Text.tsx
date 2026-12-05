import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { typography, type TextStyleToken } from '@alethea/tokens';
import { useTheme } from '@/theme';

export type TextVariant =
  | 'display/dice' | 'display/l' | 'display/m'
  | 'titulo/xl' | 'titulo/l' | 'titulo/m' | 'titulo/s' | 'titulo/xs'
  | 'corpo/l' | 'corpo/m' | 'corpo/s' | 'corpo/xs'
  | 'numero/l' | 'numero/m'
  | 'nome/l' | 'nome/m' | 'nome/s'
  | 'legenda' | 'rotulo' | 'botao' | 'navegacao' | 'campo';

export type TextTone = 'principal' | 'secundario' | 'marca' | 'sobreMarca' | 'perigo' | 'sucesso' | 'aviso';

function resolve(variant: TextVariant): TextStyleToken {
  const [group, size] = variant.split('/') as [keyof typeof typography, string | undefined];
  const entry = typography[group] as TextStyleToken | Record<string, TextStyleToken>;
  return (size ? (entry as Record<string, TextStyleToken>)[size] : entry) as TextStyleToken;
}

export type TextProps = RNTextProps & { variant?: TextVariant; tone?: TextTone; align?: 'left' | 'center' | 'right' };

/** Texto com os estilos mobile2 do Design System 2. A cor vem sempre de um token. */
export function Text({ variant = 'corpo/m', tone = 'principal', align, style, ...rest }: TextProps) {
  const { colors } = useTheme();
  return <RNText style={[resolve(variant), { color: colors.texto[tone], textAlign: align }, style]} {...rest} />;
}
