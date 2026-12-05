import { TextInput, View, type TextInputProps } from 'react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { useTheme } from '@/theme';

/** Campo de pesquisa do DS2: fundo de campo, sem rótulo visível (o placeholder diz o que procurar). */
export function SearchBar(props: TextInputProps) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1 }}>
      <TextInput
        accessibilityLabel={props.placeholder}
        placeholderTextColor={colors.texto.secundario}
        returnKeyType="search"
        {...props}
        style={[{ height: 51, borderRadius: radius.m, backgroundColor: colors.superficie.campo, paddingHorizontal: spacing.m, color: colors.texto.principal, fontFamily: fonts.texto, fontSize: 18 }, props.style]}
      />
    </View>
  );
}
