import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Brain, Droplet, Heart, Shield, Sparkles, type LucideIcon } from 'lucide-react-native';
import { fonts, spacing } from '@alethea/tokens';
import { Button, Chip, Sheet, Text } from '@/components/ui';
import type { Forma, RecursoFicha } from '@/lib/ficha';
import { useTheme } from '@/theme';

const ICONES: Record<string, LucideIcon> = { pv: Heart, vitalidade: Heart, pe: Sparkles, pm: Sparkles, san: Brain, vontade: Shield, fome: Droplet };

/** Caixas ou pontos de um recurso pequeno (Fome 2 de 5, Humanidade 7 de 10). */
export function Marcas({ forma, atual, maximo, chave, grande = false }: { forma: Exclude<Forma, 'barra'>; atual: number; maximo: number; chave: string; grande?: boolean }) {
  const { colors } = useTheme();
  const lado = forma === 'quadrados' ? (grande ? 32 : 18) : (grande ? 16 : 10);
  const cheio = chave === 'fome' ? colors.fixa.vermelhoDado : colors.superficie.marca;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xxs }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {Array.from({ length: maximo }, (_, i) => (
        <View key={i} style={{ width: lado, height: lado, borderRadius: forma === 'pontos' ? lado / 2 : 3,
          borderWidth: 1, borderColor: i < atual ? cheio : colors.borda.subtil, backgroundColor: i < atual ? cheio : 'transparent' }} />
      ))}
    </View>
  );
}

/** Um recurso da ficha, desenhado pela sua forma. Tocar abre a Sheet para mudar o valor. */
export function Recurso({ r, onPress }: { r: RecursoFicha; onPress?: () => void }) {
  const { colors } = useTheme();
  const Icon = ICONES[r.chave];
  const pct = r.maximo ? Math.min(1, r.atual / r.maximo) : 0;
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${r.nome}, ${r.atual} de ${r.maximo}`} accessibilityHint={onPress ? 'Toca para alterar' : undefined}
      style={({ pressed }) => ({ flex: 1, minWidth: 0, gap: 4, minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs }}>
        {Icon ? <Icon size={13} color={r.chave === 'fome' ? colors.fixa.vermelhoDado : colors.icone.marca} /> : null}
        <Text variant="corpo/s" style={{ flex: 1 }} numberOfLines={1}>{r.nome}</Text>
        <Text variant="corpo/s" tone="marca" style={{ fontFamily: fonts.textoMedium }}>{r.atual} / {r.maximo}</Text>
      </View>
      {r.forma === 'barra' ? (
        <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.superficie.campo, overflow: 'hidden' }}>
          <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: colors.superficie.marca }} />
        </View>
      ) : <Marcas forma={r.forma} atual={r.atual} maximo={r.maximo} chave={r.chave} />}
    </Pressable>
  );
}

/** Mudar o valor atual de um recurso: −5 −1 +1 +5 nas barras, −1 +1 nas caixas e pontos. */
export function RecursoSheet({ r, aGuardar, erro, onClose, onGuardar }: { r: RecursoFicha; aGuardar: boolean; erro?: string; onClose: () => void; onGuardar: (atual: number) => void }) {
  const [valor, setValor] = useState(r.atual);
  const passos = r.forma === 'barra' ? [-5, -1, 1, 5] : [-1, 1];
  return (
    <Sheet visible title={r.nome} onClose={onClose}>
      <View style={{ alignItems: 'center', gap: spacing.s }} accessibilityLiveRegion="polite">
        <Text variant="numero/m" align="center" tone="marca" accessibilityLabel={`${valor} de ${r.maximo}`}>{valor} / {r.maximo}</Text>
        {r.forma !== 'barra' ? <Marcas forma={r.forma} atual={valor} maximo={r.maximo} chave={r.chave} grande /> : null}
        {r.descricao ? <Text variant="corpo/s" tone="secundario" align="center">{r.descricao}</Text> : null}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.xs }}>
        {passos.map((d) => (
          <Chip key={d} label={d > 0 ? `+${d}` : `${d}`} onPress={() => setValor((v) => Math.max(0, Math.min(r.maximo, v + d)))} />
        ))}
      </View>
      {erro ? <Text variant="corpo/s" tone="perigo" align="center">{erro}</Text> : null}
      <Button label="Guardar" size="m" loading={aGuardar} onPress={() => onGuardar(valor)} />
    </Sheet>
  );
}
