import { Pressable, View } from 'react-native';
import { Link, type Href } from 'expo-router';
import { fonts, spacing } from '@alethea/tokens';
import { Text } from './Text';

/** Rodapé dos ecrãs de entrada: pergunta e link, com 44 de altura para tocar. */
export function LinkTexto({ pergunta, label, href }: { pergunta?: string; label: string; href: Href }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', columnGap: spacing.xs, marginTop: 'auto', paddingTop: spacing.l, marginBottom: spacing.l }}>
      {pergunta ? <Text variant="corpo/m" tone="secundario">{pergunta}</Text> : null}
      <Link href={href} replace asChild>
        <Pressable accessibilityRole="link" style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text variant="corpo/m" tone="marca" style={{ fontFamily: fonts.textoSemiBold, textDecorationLine: 'underline' }}>{label}</Text>
        </Pressable>
      </Link>
    </View>
  );
}
