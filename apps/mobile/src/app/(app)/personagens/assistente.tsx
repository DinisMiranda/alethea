import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, BackHandler, Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import {
  AtributosDnd, AtributosOrdem, AtributosVampiro, AumentosDnd, PassoEscolha, PassoIdentidade, PassoRecursos, PassoResumo,
  PericiasEscolher, PericiasVampiro, type PassoProps,
} from '@/components/assistente/Passos';
import { Button, Header, IconButton, Rotulo, Screen, Text } from '@/components/ui';
import { api, erroDe } from '@/lib/api';
import { fichaDoRascunho, novoRascunho, passosDe, problemasDoPasso, SISTEMAS_COM_ASSISTENTE, type Passo, type Rascunho } from '@/lib/assistente/passos';
import { apagarRascunho, guardarRascunho, lerRascunho } from '@/lib/assistente/rascunho';
import { useAuth } from '@/lib/auth';
import { useApiMutation } from '@/lib/queries';
import { catalogoDe, type Sistema, type SistemaId } from '@/lib/sistemas';
import { useCatalogoDaCampanha } from '@/lib/useCatalogo';
import type { Character } from '@/lib/types';
import { useLayout } from '@/lib/useLayout';
import { useTheme } from '@/theme';
import { estado } from '@/lib/estadoAcessivel';

/** Assistente de criação (Ordem, D&D e Vampiro). Recebe ?sistema=id e, opcionalmente, ?campanha=uuid. */
export default function Assistente() {
  const params = useLocalSearchParams<{ sistema?: string; campanha?: string }>();
  const userId = useAuth((s) => s.user?.id);
  const pedido = SISTEMAS_COM_ASSISTENTE.includes(params.sistema as SistemaId) ? (params.sistema as SistemaId) : undefined;
  const [estado, setEstado] = useState<{ r: Rascunho | null; antigo: Rascunho | null; pronto: boolean }>({ r: null, antigo: null, pronto: false });

  useEffect(() => {
    if (!userId) return;
    let vivo = true;
    lerRascunho(userId).then((guardado) => {
      if (!vivo) return;
      const valido = guardado && SISTEMAS_COM_ASSISTENTE.includes(guardado.sistema) ? guardado : null;
      // Vindo de uma campanha, a personagem fica nessa campanha mesmo que o rascunho viesse de outra.
      const comCampanha = valido && params.campanha ? { ...valido, campanha: params.campanha } : valido;
      if (comCampanha && (!pedido || comCampanha.sistema === pedido)) setEstado({ r: comCampanha, antigo: null, pronto: true });
      else if (valido && pedido) setEstado({ r: null, antigo: valido, pronto: true });
      else setEstado({ r: pedido ? novoRascunho(pedido, params.campanha) : null, antigo: null, pronto: true });
    });
    return () => { vivo = false; };
  }, [userId, pedido, params.campanha]);

  if (!estado.pronto) return <Screen><Header title="" back /><ActivityIndicator /></Screen>;

  // Rascunho de outro sistema: continuar esse ou começar o pedido.
  if (estado.antigo && pedido) {
    const antigo = estado.antigo;
    return (
      <Screen largura="texto">
        <Header title="" back />
        <View style={{ gap: spacing.m, paddingTop: spacing.l }}>
          <Text variant="titulo/l" align="center">Continuar a personagem de {catalogoDe(antigo.sistema).nome}?</Text>
          <Text variant="corpo/m" tone="secundario" align="center">
            {antigo.nome ? `Tens ${antigo.nome} a meio.` : 'Tens uma personagem a meio.'} Se começares outra, esse rascunho perde-se.
          </Text>
          <Button label="Continuar" onPress={() => setEstado({ r: params.campanha ? { ...antigo, campanha: params.campanha } : antigo, antigo: null, pronto: true })} />
          <Button label={`Começar em ${catalogoDe(pedido).nome}`} variant="contorno"
            onPress={() => setEstado({ r: novoRascunho(pedido, params.campanha), antigo: null, pronto: true })} />
        </View>
      </Screen>
    );
  }

  if (!estado.r || !userId) {
    // Sem sistema com assistente: o formulário manual faz tudo.
    return <Redirect href="/personagens/nova" />;
  }
  return <ComCatalogo inicial={estado.r} userId={userId} />;
}

/** Espera pelo catálogo da campanha (pode estar personalizado); se a personalização tirou o assistente, vai para o formulário. */
function ComCatalogo({ inicial, userId }: { inicial: Rascunho; userId: string }) {
  const { sistema, carregando, erro, tentarOutraVez } = useCatalogoDaCampanha(inicial.campanha, inicial.sistema);
  if (carregando) return <Screen><Header title="" back /><ActivityIndicator /></Screen>;
  if (erro) {
    return (
      <Screen largura="texto">
        <Header title="" back />
        <View style={{ gap: spacing.m, paddingTop: spacing.l }}>
          <Text variant="corpo/m" align="center">Não foi possível carregar as regras desta campanha.</Text>
          <Text variant="corpo/s" tone="secundario" align="center">O mestre ajustou o sistema; sem essas regras, a personagem podia sair errada.</Text>
          <Button label="Tentar outra vez" variant="contorno" size="m" onPress={tentarOutraVez} />
        </View>
      </Screen>
    );
  }
  if (!sistema.assistente) {
    return <Redirect href={{ pathname: '/personagens/nova', params: { sistema: sistema.nome, ...(inicial.campanha ? { campanha: inicial.campanha } : {}) } }} />;
  }
  return <Fluxo inicial={inicial} userId={userId} sistema={sistema} />;
}

function Fluxo({ inicial, userId, sistema }: { inicial: Rascunho; userId: string; sistema: Sistema }) {
  const { colors } = useTheme();
  const { classe } = useLayout();
  const [r, setR] = useState(inicial);
  const passos = passosDe(r.sistema, sistema);
  const i = Math.min(r.passo, passos.length - 1);
  const passo = passos[i];
  const problemas = problemasDoPasso(r, passo.id, sistema);
  // Até onde se pode saltar pela lista de passos: o primeiro com problemas.
  const alcance = passos.findIndex((p) => problemasDoPasso(r, p.id, sistema).length > 0);
  const scroll = useRef<ScrollViewInstance>(null);

  const criar = useApiMutation((body: object) => api<Character>('/characters', { method: 'POST', json: body }), [['characters']]);

  const mudar = (m: Partial<Rascunho>) => setR((x) => {
    const novo = { ...x, ...m };
    guardarRascunho(userId, novo);
    return novo;
  });
  const irPara = (n: number) => { mudar({ passo: n }); scroll.current?.scrollTo({ y: 0, animated: false }); };

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(`Passo ${i + 1} de ${passos.length}, ${passo.titulo}`);
  }, [i, passos.length, passo.titulo]);

  const ultimo = i === passos.length - 1;
  const seguinte = () => {
    if (problemas.length) return;
    if (!ultimo) return irPara(i + 1);
    // Um rascunho retomado pode ter um passo anterior por acabar (catálogo mudou): volta a esse.
    if (alcance !== -1) return irPara(alcance);
    criar.mutate(fichaDoRascunho(r, sistema), {
      onSuccess: async (c) => { await apagarRascunho(userId); router.replace(`/personagens/${c.id}`); },
    });
  };
  const anterior = () => (i > 0 ? irPara(i - 1) : router.back());
  // Android: o botão de voltar recua um passo; só sai no primeiro.
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (i === 0) return false;
      setR((x) => { const novo = { ...x, passo: Math.max(0, i - 1) }; guardarRascunho(userId, novo); return novo; });
      return true;
    });
    return () => sub.remove();
  }, [i, userId]));

  const props: PassoProps = { sistema, r, mudar };
  const corpo = conteudoDo(passo, props, erroDe(criar.error));
  const aviso = problemas[0] ? <Text variant="corpo/s" tone="aviso" align={classe === 'compacto' ? 'center' : 'left'} accessibilityLiveRegion="polite">{problemas[0]}</Text> : null;

  const progresso = (
    <View style={{ gap: spacing.xxs }}>
      <View style={{ flexDirection: 'row', gap: spacing.xxs }} accessibilityRole="progressbar" accessibilityLabel={`Passo ${i + 1} de ${passos.length}`}>
        {passos.map((p, n) => (
          <View key={p.id} style={{ flex: 1, height: 3, borderRadius: radius.pill, backgroundColor: n <= i ? colors.superficie.marca : colors.superficie.campo }} />
        ))}
      </View>
      <Rotulo>Passo {i + 1} de {passos.length}</Rotulo>
    </View>
  );

  if (classe === 'largo') {
    return (
      <Screen largura="lista" divisor={false}>
        <Header title={sistema.nome} align="centro" />
        <View style={{ flex: 1, flexDirection: 'row', gap: spacing.xl }}>
          <View style={{ width: 320, gap: spacing.m }}>
            {progresso}
            <View accessibilityRole="list">
              {passos.map((p, n) => {
                const feito = n < i;
                const pode = alcance === -1 || n <= alcance;
                return (
                  <Pressable key={p.id} accessibilityRole="button" {...estado({ disabled: !pode })} disabled={!pode} onPress={() => irPara(n)}
                    accessibilityLabel={`${p.titulo}${n === i ? ', atual' : feito ? ', feito' : ''}`}
                    style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.s, opacity: pode ? 1 : 0.45 }}>
                    <View style={{ width: 22, height: 22, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5,
                      borderColor: colors.borda.marca, backgroundColor: feito ? colors.superficie.marca : 'transparent' }}>
                      {feito ? <Check size={12} color={colors.texto.sobreMarca} /> : <Text variant="corpo/xs" tone="marca">{n + 1}</Text>}
                    </View>
                    <Text variant="corpo/m" tone={n === i ? 'marca' : 'principal'} style={{ fontFamily: n === i ? fonts.textoBold : fonts.texto }}>{p.titulo}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text variant="corpo/s" tone="secundario">{passo.ajuda}</Text>
          </View>
          <View style={{ flex: 1, gap: spacing.s }}>
            <Text variant="titulo/xl" accessibilityRole="header">{passo.titulo}</Text>
            <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: spacing.l }} keyboardShouldPersistTaps="handled">{corpo}</ScrollView>
            {aviso}
            <View style={{ flexDirection: 'row', gap: spacing.s, paddingBottom: spacing.m }}>
              <View style={{ flex: 1 }}><Button label={i ? 'Anterior' : 'Sair'} variant="contorno" size="m" onPress={anterior} /></View>
              <View style={{ flex: 1 }}>
                <Button label={ultimo ? 'Criar personagem' : 'Seguinte'} size="m" disabled={problemas.length > 0} loading={criar.isPending} onPress={seguinte} />
              </View>
            </View>
          </View>
        </View>
      </Screen>
    );
  }

  const medio = classe === 'medio';
  return (
    <Screen largura="texto" divisor={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s, paddingVertical: spacing.xs }}>
        <IconButton Icon={ArrowLeft} label={i ? 'Passo anterior' : 'Sair do assistente'} onPress={anterior} />
        <Text variant="titulo/s" align="center" style={{ flex: 1, fontFamily: fonts.goticaSemiBold }} numberOfLines={1}>{sistema.nome}</Text>
        {ultimo ? <View style={{ width: 44 }} /> : (
          <IconButton Icon={ArrowRight} label="Seguinte" disabled={problemas.length > 0} onPress={seguinte} />
        )}
      </View>
      {progresso}
      {medio ? <Text variant="titulo/xl" accessibilityRole="header" style={{ marginTop: spacing.s }}>{passo.titulo}</Text> : null}
      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ paddingVertical: spacing.m }} keyboardShouldPersistTaps="handled">{corpo}</ScrollView>
      <View style={{ gap: spacing.xxs, paddingBottom: spacing.m }}>
        {!medio ? <Text variant="titulo/xl" align="center" accessibilityRole="header">{passo.titulo}</Text> : null}
        <Text variant="corpo/s" tone="secundario" align={medio ? 'left' : 'center'}>{passo.ajuda}</Text>
        {aviso}
        {ultimo ? <Button label="Criar personagem" size="m" disabled={problemas.length > 0} loading={criar.isPending} onPress={seguinte} /> : null}
      </View>
    </Screen>
  );
}

function conteudoDo(passo: Passo, p: PassoProps, erro?: string) {
  if (passo.id === 'identidade') return <PassoIdentidade {...p} />;
  if (passo.id.startsWith('escolha:')) return <PassoEscolha {...p} escolha={passo.id.slice('escolha:'.length)} />;
  if (passo.id === 'atributos') {
    if (p.sistema.id === 'ordem') return <AtributosOrdem {...p} />;
    if (p.sistema.id === 'dnd5e') return <AtributosDnd {...p} />;
    return <AtributosVampiro {...p} />;
  }
  if (passo.id === 'aumentos') return <AumentosDnd {...p} />;
  if (passo.id === 'pericias') return p.sistema.id === 'vtm5' ? <PericiasVampiro {...p} /> : <PericiasEscolher {...p} />;
  if (passo.id === 'recursos') return <PassoRecursos {...p} />;
  return <PassoResumo {...p} erro={erro} />;
}
