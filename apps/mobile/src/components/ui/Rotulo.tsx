import { fonts } from '@alethea/tokens';
import { Text, type TextProps } from './Text';

/** Rótulo de secção ("CAMPANHAS ATIVAS"): 12, SemiBold, cor da marca, maiúsculas. */
export function Rotulo({ children, style, ...rest }: TextProps) {
  return (
    <Text variant="corpo/xs" tone="marca" accessibilityRole="header" style={[{ fontFamily: fonts.textoSemiBold, textTransform: 'uppercase' }, style]} {...rest}>
      {children}
    </Text>
  );
}
