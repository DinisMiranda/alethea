import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { BookOpen, Dices, Pencil, UserRound, UserRoundPlus, Users, type LucideIcon } from 'lucide-react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { Text } from '@/components/ui';
import { useMesa } from '@/lib/mesa';
import type { Character } from '@/lib/types';
import { useTheme } from '@/theme';

function Atalho({ label, Icon, onPress }: { label: string; Icon: LucideIcon; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => ({ flex: 1, minHeight: 72, alignItems: 'center', justifyContent: 'center', gap: spacing.xxs, borderRadius: radius.m, backgroundColor: colors.superficie.cartao, opacity: pressed ? 0.7 : 1 })}>
      <Icon size={22} color={colors.icone.marca} />
      <Text variant="corpo/s" align="center" numberOfLines={1} style={{ fontFamily: fonts.textoSemiBold }}>{label}</Text>
    </Pressable>
  );
}

/** O que se usa durante a sessão, a um toque do topo da campanha: ficha, dados, diário e notas. */
export function Atalhos({ campaignId, sistema, mestre, ficha, onMesa }: {
  campaignId: string; sistema: string; mestre: boolean;
  /** A minha ficha nesta campanha; undefined enquanto não se sabe, null se ainda não há. */
  ficha: Character | null | undefined; onMesa: () => void;
}) {
  const abrirDados = useMesa((s) => s.abrirDados);
  return (
    <View style={{ flexDirection: 'row', gap: spacing.xs }}>
      {mestre ? <Atalho label="Fichas" Icon={Users} onPress={onMesa} />
        : ficha === null ? <Atalho label="Criar ficha" Icon={UserRoundPlus} onPress={() => router.push({ pathname: '/personagens/nova', params: { campanha: campaignId, sistema } })} />
        : <Atalho label="Ficha" Icon={UserRound} onPress={() => (ficha ? router.push(`/personagens/${ficha.id}`) : onMesa())} />}
      <Atalho label="Dados" Icon={Dices} onPress={abrirDados} />
      <Atalho label="Diário" Icon={BookOpen} onPress={() => router.push({ pathname: '/campanhas/diario', params: { id: campaignId } })} />
      <Atalho label="Nova nota" Icon={Pencil} onPress={() => router.push({ pathname: '/notas/nova', params: { campanha: campaignId } })} />
    </View>
  );
}
