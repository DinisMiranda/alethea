import { Pressable, ScrollView, View } from 'react-native';
import { CalendarDays, Dices, Pencil, User, Users, type LucideIcon } from 'lucide-react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { radius, spacing } from '@alethea/tokens';
import { porLer } from '@/lib/home';
import { LARGURA_RAIL } from '@/lib/layout';
import { useMesa } from '@/lib/mesa';
import { useNotifications } from '@/lib/queries';
import { useLayout } from '@/lib/useLayout';
import { useTheme } from '@/theme';
import { D20Icon } from './D20Icon';
import { LogoSymbol, Text } from './ui';

export { D20Icon } from './D20Icon';

const ITEMS: Record<string, { label: string; Icon: LucideIcon }> = {
  campanhas: { label: 'Campanhas', Icon: CalendarDays },
  personagens: { label: 'Personagens', Icon: Users },
  notas: { label: 'Notas', Icon: Pencil },
  perfil: { label: 'Perfil', Icon: User },
};

/** Círculo dourado com rótulo: um destino da barra. O anel marca o ativo. */
function Item({ label, Icon, active, onPress, role = 'tab', aviso = 0 }: { label: string; Icon: LucideIcon; active: boolean; onPress: () => void; role?: 'tab' | 'button'; aviso?: number }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole={role} accessibilityLabel={aviso ? `${label}, ${aviso} ${aviso === 1 ? 'aviso' : 'avisos'} por ler` : label} accessibilityState={role === 'tab' ? { selected: active } : undefined} onPress={onPress}
      style={({ pressed }) => ({ width: 72, alignItems: 'center', gap: spacing.xxs, opacity: pressed ? 0.8 : 1 })}>
      <View style={{ width: 44, height: 44, borderRadius: radius.pill, backgroundColor: colors.superficie.marca, alignItems: 'center', justifyContent: 'center', borderWidth: active ? 2 : 0, borderColor: colors.texto.principal }}>
        <Icon size={20} color={colors.icone.sobreMarca} strokeWidth={1.8} />
        {/* Avisos por ler: um ponto azul no Perfil (o sino saiu da Home). */}
        {aviso ? <View pointerEvents="none" style={{ position: 'absolute', top: 1, right: 1, width: 10, height: 10, borderRadius: radius.pill, backgroundColor: colors.superficie.destaque, borderWidth: 1.5, borderColor: colors.superficie.fundo }} /> : null}
      </View>
      <Text variant="navegacao" numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

/**
 * Botão azul do centro: toque = Início; toque longo = Menu dos Dados (Drafts3).
 * Já no Início, o toque abre também os dados: o toque longo sozinho não se descobre.
 */
function BotaoInicio({ active, onPress }: { active: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const abrirDados = useMesa((s) => s.abrirDados);
  const tocar = active ? abrirDados : onPress;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={active ? 'Lançar dados' : 'Início'} accessibilityHint={active ? undefined : 'Mantém premido para abrir os dados'}
      accessibilityState={{ selected: active }}
      accessibilityActions={[{ name: 'activate', label: active ? 'Lançar dados' : 'Início' }, { name: 'longpress', label: 'Abrir os dados' }]}
      onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'longpress' ? abrirDados() : tocar())}
      onPress={tocar} onLongPress={abrirDados} delayLongPress={350}
      style={({ pressed }) => ({
        width: 70, height: 70, borderRadius: radius.pill, backgroundColor: colors.superficie.destaque, alignItems: 'center', justifyContent: 'center',
        borderWidth: active ? 2 : 0, borderColor: colors.texto.principal, opacity: pressed ? 0.85 : 1,
      })}>
      <D20Icon color={colors.icone.sobreDestaque} />
    </Pressable>
  );
}

/**
 * Barra de navegação do DS2. No telemóvel fica em baixo: quatro destinos e o botão Início ao centro.
 * No iPad e no PC fica à esquerda (rail), com um item "Dados" à parte, porque com o rato
 * o toque longo não se descobre.
 */
export function NavBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { colors } = useTheme();
  const { rail } = useLayout();
  const abrirDados = useMesa((s) => s.abrirDados);
  const current = state.routes[state.index]?.name;
  /** O navegador de tabs navega pela chave da rota, não pelo nome. */
  const ir = (name: string) => {
    const route = state.routes.find((r) => r.name === name);
    if (route) navigateToTab(route.key);
  };
  const avisos = porLer(useNotifications().data);
  const item = (name: string) => <Item key={name} {...ITEMS[name]} active={current === name} onPress={() => ir(name)} aviso={name === 'perfil' ? avisos : 0} />;

  if (rail) {
    return (
      <View style={{ width: LARGURA_RAIL + insets.left, paddingLeft: insets.left, backgroundColor: colors.superficie.fundo, borderRightWidth: 1, borderRightColor: colors.borda.subtil }}>
        {/* Com o iPhone deitado a altura não chega para tudo: a barra lateral faz scroll. */}
        <ScrollView accessibilityRole="tablist" showsVerticalScrollIndicator={false}
          contentContainerStyle={{ alignItems: 'center', gap: spacing.l, paddingTop: insets.top + spacing.l, paddingBottom: insets.bottom + spacing.l }}>
        <LogoSymbol size={44} />
        <BotaoInicio active={current === 'index'} onPress={() => ir('index')} />
        <Item label="Dados" Icon={Dices} role="button" active={false} onPress={abrirDados} />
        {['campanhas', 'personagens', 'notas', 'perfil'].map(item)}
        </ScrollView>
      </View>
    );
  }

  return (
    <View accessibilityRole="tablist"
      style={{
        flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: spacing.xxs,
        paddingTop: spacing.s, paddingBottom: Math.max(insets.bottom, spacing.s), backgroundColor: colors.superficie.fundo,
      }}>
      {item('campanhas')}
      {item('personagens')}
      <View style={{ width: 72, alignItems: 'center', marginBottom: spacing.m }}>
        <BotaoInicio active={current === 'index'} onPress={() => ir('index')} />
      </View>
      {item('notas')}
      {item('perfil')}
    </View>
  );
}
