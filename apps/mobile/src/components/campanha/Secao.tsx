import { useState, type PropsWithChildren } from 'react';
import { Pressable, View } from 'react-native';
import { Check, ChevronDown, ChevronUp } from 'lucide-react-native';
import { fonts, spacing } from '@alethea/tokens';
import { Rotulo, Text } from '@/components/ui';
import type { Referencia } from '@/lib/sistemas';
import { useTheme } from '@/theme';
import { estado } from '@/lib/estadoAcessivel';

/** Título de secção da página da campanha: nome gótico, contagem à direita e filete dourado (a "rubrica"). */
export function Secao({ titulo, contagem, acao, children, onLayout }: PropsWithChildren<{ titulo: string; contagem?: string; acao?: { label: string; accessibilityLabel?: string; onPress: () => void }; onLayout?: (y: number) => void }>) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing.xs }} onLayout={onLayout ? (e) => onLayout(e.nativeEvent.layout.y) : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingBottom: spacing.xxs,
        borderBottomWidth: 1, borderBottomColor: colors.borda.marca }}>
        <Text variant="nome/s" accessibilityRole="header">{titulo}</Text>
        {acao ? (
          <Pressable accessibilityRole="button" accessibilityLabel={acao.accessibilityLabel ?? acao.label} onPress={acao.onPress} hitSlop={8}
            style={{ minHeight: 44, justifyContent: 'flex-end', paddingBottom: 2 }}>
            <Text variant="corpo/s" tone="marca" style={{ fontFamily: fonts.textoSemiBold }}>{acao.label}</Text>
          </Pressable>
        ) : contagem ? <Rotulo accessibilityRole="text">{contagem}</Rotulo> : null}
      </View>
      {children}
    </View>
  );
}

/** Lista numerada com números góticos dourados ("Como se joga", "Para o mestre"). */
export function ListaNumerada({ itens }: { itens: string[] }) {
  return (
    <View style={{ gap: spacing.xs }} accessibilityRole="list">
      {itens.map((t, i) => (
        <View key={t} style={{ flexDirection: 'row', gap: spacing.xs }}>
          <Text variant="nome/s" tone="marca" style={{ minWidth: 22 }} accessibilityElementsHidden importantForAccessibility="no">{i + 1}</Text>
          <Text variant="corpo/s" style={{ flex: 1, paddingTop: 3 }} accessibilityLabel={`${i + 1}. ${t}`}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

/** Tabela regrada (CD, modificadores…): rótulo à esquerda, valor à direita, sem caixa à volta. */
export function TabelaReferencia({ referencia, fechavel = false, aberta: inicial = true }: { referencia: Referencia; fechavel?: boolean; aberta?: boolean }) {
  const { colors } = useTheme();
  const [aberta, setAberta] = useState(inicial);
  const mostrar = !fechavel || aberta;
  const Seta = aberta ? ChevronUp : ChevronDown;
  return (
    <View>
      <Pressable disabled={!fechavel} onPress={() => setAberta((a) => !a)} accessibilityRole={fechavel ? 'button' : 'header'}
        {...estado(fechavel ? { expanded: aberta } : undefined)}
        style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Rotulo accessibilityRole="text">{referencia.titulo}</Rotulo>
        {fechavel ? <Seta size={18} color={colors.icone.marca} /> : null}
      </Pressable>
      {mostrar ? referencia.linhas.map((l) => (
        <View key={l.rotulo} accessible accessibilityLabel={`${l.rotulo}: ${l.valor}`}
          style={{ minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.s,
            borderBottomWidth: 1, borderBottomColor: colors.borda.subtil }}>
          <Text variant="corpo/s" tone="secundario" style={{ flexShrink: 1 }}>{l.rotulo}</Text>
          <Text variant="corpo/s" style={{ fontFamily: fonts.textoSemiBold, textAlign: 'right' }}>{l.valor}</Text>
        </View>
      )) : null}
    </View>
  );
}

/** Quadrado de visto de 22 (checklist da sessão zero). */
export function Visto({ marcado }: { marcado: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: 22, height: 22, borderRadius: 4, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center',
      borderColor: colors.borda.marca, backgroundColor: marcado ? colors.superficie.marca : 'transparent' }}>
      {marcado ? <Check size={16} strokeWidth={3} color={colors.icone.sobreMarca} /> : null}
    </View>
  );
}
