import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarDays, Pencil, User, Users, type LucideIcon } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { fonts, spacing } from '@alethea/tokens';
import { useTheme } from '@/theme';
import { Text } from './ui';

const ITEMS: Record<string, { label: string; Icon: LucideIcon }> = {
  campanhas: { label: 'Campanhas', Icon: CalendarDays },
  personagens: { label: 'Personagens', Icon: Users },
  notas: { label: 'Notas', Icon: Pencil },
  perfil: { label: 'Perfil', Icon: User },
};

/** Ícone do d20: o ícone-chave da app (capítulo 08). */
export function D20Icon({ size = 37, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.4} strokeLinejoin="round">
      <Path d="M12 2 L21 7 L21 17 L12 22 L3 17 L3 7 Z" />
      <Path d="M12 7 L17 15 L7 15 Z" />
      <Path d="M12 2 L12 7 M3 7 L12 7 L21 7 M3 7 L7 15 M21 7 L17 15 M7 15 L3 17 M17 15 L21 17 M7 15 L12 22 L17 15" />
    </Svg>
  );
}

type TabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigation: { navigate: (name: string) => void };
};

/** Tab bar do DS2: quatro destinos em círculos dourados e o dado ao centro, em azul. */
export function NavBar({ state, navigation }: TabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const current = state.routes[state.index]?.name;
  const order = ['campanhas', 'personagens', 'dados', 'notas', 'perfil'];

  return (
    <View
      style={{
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end',
        paddingHorizontal: spacing.l, paddingTop: spacing.s, paddingBottom: Math.max(insets.bottom, spacing.s),
        backgroundColor: colors.superficie.fundo,
      }}
    >
      {order.map((name) => {
        const active = current === name;
        if (name === 'dados') {
          return (
            <Pressable key={name} accessibilityRole="button" accessibilityLabel="Dados" accessibilityState={{ selected: active }}
              onPress={() => navigation.navigate(name)}
              style={({ pressed }) => ({ width: 70, height: 70, borderRadius: 35, backgroundColor: colors.superficie.destaque, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.m, opacity: pressed ? 0.85 : 1 })}>
              <D20Icon color={colors.icone.sobreDestaque} />
            </Pressable>
          );
        }
        const { label, Icon } = ITEMS[name];
        return (
          <Pressable key={name} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: active }}
            onPress={() => navigation.navigate(name)} style={{ alignItems: 'center', gap: spacing.xxs, minWidth: 56 }}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.superficie.marca, alignItems: 'center', justifyContent: 'center', borderWidth: active ? 2 : 0, borderColor: colors.texto.principal }}>
              <Icon size={20} color={colors.icone.sobreMarca} strokeWidth={1.8} />
            </View>
            <Text style={{ fontFamily: fonts.textoBold, fontSize: 11, color: colors.texto.principal }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
