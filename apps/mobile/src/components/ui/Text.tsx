import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { fonts, typography, type TextStyleToken } from '@alethea/tokens';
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

/** Rótulos de altura fixa (barra de navegação, número no dado): não crescem com o tamanho do texto. */
const FIXOS: TextVariant[] = ['navegacao', 'display/dice'];
/** Com "Texto em negrito", cada peso do Afacad sobe um degrau. */
const MAIS_FORTE: Record<string, string> = {
  [fonts.textoLight]: fonts.texto,
  [fonts.texto]: fonts.textoSemiBold,
  [fonts.textoMedium]: fonts.textoBold,
  [fonts.textoSemiBold]: fonts.textoBold,
};

/** Texto com os estilos mobile2 do Design System 2. A cor vem sempre de um token. */
export function Text({ variant = 'corpo/m', tone = 'principal', align, style, ...rest }: TextProps) {
  const { colors, aparencia } = useTheme();
  const base = resolve(variant);
  const escala = FIXOS.includes(variant) ? 1 : aparencia.escalaTexto;
  const ajustado = escala === 1 && !aparencia.negrito ? base : {
    ...base,
    fontSize: base.fontSize * escala,
    lineHeight: base.lineHeight ? base.lineHeight * escala : undefined,
    fontFamily: aparencia.negrito ? MAIS_FORTE[base.fontFamily] ?? base.fontFamily : base.fontFamily,
  };
  return <RNText maxFontSizeMultiplier={FIXOS.includes(variant) ? 1.2 : undefined} style={[ajustado, { color: colors.texto[tone], textAlign: align }, style]} {...rest} />;
}
