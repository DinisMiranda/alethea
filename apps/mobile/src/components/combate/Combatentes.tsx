import { Pressable, View } from 'react-native';
import { EyeOff } from 'lucide-react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { BarraProgresso, Text } from '@/components/ui';
import { textoVida } from '@/lib/combate';
import type { Combate, Combatente } from '@/lib/types';
import { useTheme } from '@/theme';

/** Uma linha da ordem de iniciativa (TV T3): valor, nome, vida e condições. Quem joga tem contorno dourado. */
export function LinhaCombatente({ p, aJogar, meu, onPress }: { p: Combatente; aJogar: boolean; meu: boolean; onPress?: () => void }) {
  const { colors } = useTheme();
  const vida = textoVida(p);
  const caido = p.saude === 'caido';
  const lido = [
    p.nome, meu ? 'a tua personagem' : null, aJogar ? 'a jogar' : null, p.iniciativa !== null ? `iniciativa ${p.iniciativa}` : 'sem iniciativa',
    vida ? (typeof p.pvMaximo === 'number' ? `${vida} de vida` : vida) : null, ...p.condicoes, p.visivel ? null : 'escondido dos jogadores',
  ].filter(Boolean).join(', ');
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : 'text'} accessibilityLabel={lido}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', gap: spacing.s, minHeight: 64, paddingVertical: spacing.s, paddingHorizontal: spacing.s,
        borderRadius: radius.m, borderWidth: 1.5, borderColor: aJogar ? colors.borda.marca : 'transparent',
        backgroundColor: colors.superficie.cartao, opacity: pressed ? 0.7 : 1,
      })}>
      <Text variant="nome/m" tone={aJogar ? 'marca' : 'secundario'} align="center" style={{ minWidth: 40 }}>{p.iniciativa ?? '–'}</Text>
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <Text variant="corpo/m" tone={aJogar ? 'marca' : caido ? 'secundario' : 'principal'} numberOfLines={1}
            style={{ flex: 1, fontFamily: fonts.textoSemiBold }}>{meu ? `${p.nome} (tu)` : p.nome}</Text>
          {p.visivel ? null : <EyeOff size={16} color={colors.icone.secundario} />}
          {vida ? <Text variant="corpo/s" tone={caido ? 'perigo' : 'secundario'} style={{ fontFamily: fonts.textoSemiBold }}>{vida}</Text> : null}
        </View>
        {typeof p.pvMaximo === 'number' ? <BarraProgresso atual={p.pvAtual ?? 0} maximo={p.pvMaximo} label={`Vida de ${p.nome}`} /> : null}
        {p.condicoes.length ? <Text variant="corpo/s" tone="aviso">{p.condicoes.join(' · ')}</Text> : null}
      </View>
    </Pressable>
  );
}

export function ListaCombatentes({ combate: c, eu, podeAbrir, onAbrir }: { combate: Combate; eu?: string; podeAbrir: (p: Combatente) => boolean; onAbrir: (id: string) => void }) {
  return (
    <View style={{ gap: spacing.xs }}>
      {c.combatentes.map((p) => (
        <LinhaCombatente key={p.id} p={p} aJogar={p.id === c.turno} meu={!!eu && p.ownerId === eu && c.papel === 'jogador'}
          onPress={podeAbrir(p) ? () => onAbrir(p.id) : undefined} />
      ))}
    </View>
  );
}
