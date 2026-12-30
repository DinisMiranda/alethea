import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Bookmark, ChevronLeft, History, Minus, Plus, X } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { fonts, radius, spacing } from '@alethea/tokens';
import { Mesa2D } from '@/components/dados/Mesa2D';
import { MesaGL } from '@/components/dados/MesaGL';
import type { EstadoMesa, Motor } from '@/components/dados/motor';
import { Placa } from '@/components/dados/Placa';
import { Prateleira } from '@/components/dados/Prateleira';
import { Registo } from '@/components/dados/Registo';
import { useAgitar } from '@/components/dados/useAgitar';
import { Button, Header, IconButton, Screen, Sheet, Text, TextField } from '@/components/ui';
import { ApiError, erroDe } from '@/lib/api';
import { bonito, eDado, escrever, juntar, ler, modificador, modificar, quantos } from '@/lib/dados/expressao';
import { dadosDoRoll, detalheTexto, planoDaExpressao } from '@/lib/dados/mao';
import { textoGrau } from '@/lib/ficha';
import { useMesa } from '@/lib/mesa';
import { useGuardarFormula, useRolar } from '@/lib/queries';
import type { Roll } from '@/lib/types';
import { useLayout } from '@/lib/useLayout';
import { useTheme } from '@/theme';

const OCUPADO: EstadoMesa[] = ['agarrado', 'a-espera', 'a-rolar'];
const SEM_REDE = 'Sem ligação ao serviço Dados.';

/** O que o leitor de ecrã anuncia quando os dados param. */
function anuncio(roll: Roll) {
  const r = roll.detail.resultado, g = textoGrau(r?.grau);
  const total = r?.modo === 'pool' ? `${roll.total} ${roll.total === 1 ? 'sucesso' : 'sucessos'}` : `Saiu ${roll.total}`;
  return `${total}${g ? `, ${g.texto}` : ''}. ${detalheTexto(roll)}.${roll.local ? ' Lançado sem ligação: só tu vês.' : ''}`;
}

/**
 * Dados: a mesa de couro. Compor o lançamento (prateleira, expressão, modificador), lançar com um
 * toque ou atirando os dados, e ver o resultado do servidor nas faces. Histórico e fórmulas ao lado.
 */
export default function Dados() {
  const { colors, name: tema, reduzirMovimento } = useTheme();
  const { classe, compacto, height } = useLayout();
  const largo = classe === 'largo';
  const { testeMesa, sairDoTeste, lancarAoAbrir, consumirLancamento } = useMesa();
  const rolar = useRolar();
  const guardar = useGuardarFormula();

  const [expressao, setExpressao] = useState('1d20');
  const [estado, setEstado] = useState<EstadoMesa>('vazio');
  const [roll, setRoll] = useState<Roll | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [erroCampo, setErroCampo] = useState<string | null>(null);
  /** undefined: a preparar; null: sem GL (mesa 2D). */
  const [motor, setMotor] = useState<Motor | null | undefined>(undefined);
  const [lido, setLido] = useState('');
  const [registoAberto, setRegistoAberto] = useState(false);
  const [aGuardar, setAGuardar] = useState(false);
  const [nomeFormula, setNomeFormula] = useState('');
  const pendente = useRef<Roll | null>(null);

  // Um pedido do menu rápido ou da ficha: a expressão entra já, e o lançamento sai quando a mesa estiver pronta.
  const [pedidoVisto, setPedidoVisto] = useState<number | null>(null);
  if (lancarAoAbrir && lancarAoAbrir.id !== pedidoVisto) {
    setPedidoVisto(lancarAoAbrir.id);
    if (lancarAoAbrir.expressao) setExpressao(lancarAoAbrir.expressao);
    setErro(null); setErroCampo(null);
  }

  const leitura = ler(expressao);
  const erroExpressao = expressao.trim() && leitura.erro ? leitura.erro : null;
  const plano = useMemo(() => (testeMesa ? testeMesa.plano : planoDaExpressao(expressao)), [testeMesa, expressao]);
  const chavePlano = plano ? plano.map((d) => `${d.tipo}${d.variante}${d.cor}`).join() : '';
  const limite = compacto ? 12 : 20;
  const ocupado = OCUPADO.includes(estado);
  // d2 e d3 não têm sólido: uma mão só com eles lança-se sem 3D, com o resultado só na placa.
  const temDados = testeMesa ? plano!.length > 0 : !leitura.erro && leitura.termos.some(eDado);
  const podeLancar = temDados && !ocupado;
  const textoMao = testeMesa ? testeMesa.resumo : leitura.erro ? '' : bonito(escrever(leitura.termos));

  // A mesa 3D mostra a mão quando ela muda, quando o motor fica pronto (ou é refeito ao mudar de tema) e
  // quando acaba um lançamento durante o qual a mão mudou. Com a expressão inválida, a mesa fica vazia.
  const aplicado = useRef<{ motor: Motor | null; chave: string | null }>({ motor: null, chave: null });
  useEffect(() => {
    if (!motor || OCUPADO.includes(motor.estado)) return;
    if (aplicado.current.motor === motor && aplicado.current.chave === chavePlano) return;
    motor.definirMao(plano ?? []);
    aplicado.current = { motor, chave: chavePlano };
  }, [motor, plano, chavePlano, ocupado]);

  const corpo = () => (testeMesa ? testeMesa.body : { expression: expressao.replace(/\s/g, '') });

  /** Pedido ao serviço Dados. Os erros de expressão vão para o campo; os outros para a placa. */
  const pedir = async () => {
    setErro(null); setErroCampo(null);
    const r = await rolar.mutateAsync(corpo());
    pendente.current = r;
    return dadosDoRoll(r);
  };
  const assentou = () => {
    const r = pendente.current;
    if (!r) return;
    setRoll(r);
    const texto = anuncio(r);
    setLido(texto);
    // No Android e na web chega a região viva; no iOS é preciso anunciar.
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(texto);
  };
  const falhou = (e: unknown) => {
    if (e instanceof ApiError && (e.status === 400 || e.status === 422) && !testeMesa) setErroCampo(e.message);
    else setErro(erroDe(e, { 503: 'O serviço Dados não respondeu.' }) ?? SEM_REDE);
  };

  /** Sem 3D (sem GL, ou só d2 e d3): pede e mostra o resultado na placa (e as silhuetas, na mesa 2D). */
  const lancar2d = async () => {
    setEstado('a-espera'); setLido('');
    try { await pedir(); setEstado('resultado'); assentou(); } catch (e) { setEstado('mao'); falhou(e); }
  };
  /** Lança a mão. "ocupado" quer dizer que ainda não dá (mesa a preparar ou a meio de outro lançamento). */
  const lancar = (): 'lancou' | 'ocupado' | 'impossivel' => {
    if (ocupado || motor === undefined) return 'ocupado';
    if (!temDados) return 'impossivel';
    if (motor && plano?.length) return motor.lancar() ? 'lancou' : 'ocupado';
    void lancar2d();
    return 'lancou';
  };
  const lancarRef = useRef(lancar);
  useEffect(() => { lancarRef.current = lancar; });

  // No telemóvel, abanar também lança: os dados chocalham na mão enquanto se abana e saem quando se pára.
  // Sem mesa 3D (ou só com d2 e d3) lança quando se pára de abanar.
  useAgitar(!aGuardar && !registoAberto,
    () => { if (motor && plano?.length && !ocupado) motor.agitar(); },
    (lado) => {
      if (motor && plano?.length) { if (motor.estado === 'agarrado') motor.atirar(lado); }
      else void lancarRef.current();
    });

  // O pedido do menu rápido ou da ficha lança-se assim que a mesa estiver livre e com a mão certa.
  useEffect(() => {
    if (!lancarAoAbrir || pedidoVisto !== lancarAoAbrir.id || motor === undefined || ocupado) return;
    const id = lancarAoAbrir.id;
    const t = setTimeout(() => { if (lancarRef.current() !== 'ocupado') consumirLancamento(id); }, 0);
    return () => clearTimeout(t);
  }, [lancarAoAbrir, pedidoVisto, motor, ocupado, chavePlano, consumirLancamento]);

  const limpar = () => {
    if (testeMesa || ocupado) return;
    setExpressao(''); setRoll(null); setErro(null); setErroCampo(null);
    motor?.limpar();
  };
  const limparRef = useRef(limpar);
  useEffect(() => { limparRef.current = limpar; });

  // Na web: Esc tira os dados da mesa (fora dos campos de texto).
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || (document.activeElement as HTMLElement | null)?.tagName === 'INPUT') return;
      limparRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const mudarExpressao = (e: string) => { setExpressao(e); setErro(null); setErroCampo(null); if (roll) setRoll(null); };
  const sair = () => { sairDoTeste(); setRoll(null); setErro(null); };

  const aoEstado = (e: EstadoMesa) => {
    setEstado(e);
    if (e === 'agarrado') setLido('');
    if (e === 'mao' || e === 'vazio') pendente.current = null;
  };
  /** O motor muda quando muda o tema. Se o antigo morrer a meio de um lançamento, o resultado aparece sem animação. */
  const aoPronto = (m: Motor | null | undefined) => {
    if (m === undefined) {
      if (pendente.current) { assentou(); pendente.current = null; }
      setEstado((e) => (OCUPADO.includes(e) ? 'mao' : e));
    }
    setMotor(m);
  };

  const dados2d = estado === 'resultado' && roll ? dadosDoRoll(roll).slice(0, limite) : (plano ?? []).slice(0, limite);
  const foraDaMesa = roll ? Math.max(0, dadosDoRoll(roll).length - limite) : 0;
  const mod = modificador(expressao);

  // No telemóvel a mesa fica com o que sobra depois do cabeçalho, da composição e da barra de navegação.
  const alturaMesa = compacto ? Math.max(340, height - 470) : classe === 'medio' ? 560 : undefined;

  const mesa = (
    <View style={{ flex: largo ? 1 : undefined, height: alturaMesa, minHeight: largo ? 420 : undefined, borderRadius: radius.l, borderWidth: 1, borderColor: colors.mesa.orla, backgroundColor: colors.mesa.feltro, overflow: 'hidden' }}
      accessibilityLabel="Mesa de dados">
      {testeMesa ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingLeft: spacing.m, backgroundColor: colors.mesa.placa, borderBottomWidth: 1, borderBottomColor: colors.mesa.orla }}>
          <Text variant="corpo/s" tone="marca" style={{ flex: 1, fontFamily: fonts.textoSemiBold }} numberOfLines={2}>{testeMesa.titulo}</Text>
          {testeMesa.fichaId ? (
            <Pressable onPress={() => { const id = testeMesa.fichaId!; sair(); router.navigate(`/personagens/${id}`); }} disabled={ocupado} accessibilityRole="button" accessibilityLabel="Voltar à ficha"
              style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2, opacity: ocupado ? 0.35 : 1 }}>
              <ChevronLeft size={16} color={colors.icone.marca} />
              <Text variant="corpo/s" tone="marca" style={{ fontFamily: fonts.textoSemiBold, textDecorationLine: 'underline' }}>Ficha</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={sair} disabled={ocupado} accessibilityRole="button" accessibilityLabel="Sair do teste da ficha"
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: ocupado ? 0.35 : 1 }}>
            <X size={18} color={colors.icone.secundario} />
          </Pressable>
        </View>
      ) : null}
      <View style={{ backgroundColor: colors.mesa.placa, borderBottomWidth: 1, borderBottomColor: colors.mesa.orla }}>
        <Placa estado={estado} roll={roll} mao={temDados ? textoMao : ''} erro={erro} foraDaMesa={foraDaMesa} reduzir={reduzirMovimento}
          dica={motor === null ? (Platform.OS === 'web' ? 'Carrega em Lançar' : 'Carrega em Lançar ou abana o telemóvel') : Platform.OS === 'web' ? 'Toca na mesa para lançar · arrasta e solta para atirar' : 'Toca, arrasta e solta, ou abana o telemóvel'}
          onTentar={() => { setErro(null); void lancar(); }} />
        {/* Losango ao meio da costura, como o divisor da app. */}
        <View style={{ position: 'absolute', left: '50%', bottom: -5, width: 9, height: 9, marginLeft: -4.5, backgroundColor: colors.superficie.marca, transform: [{ rotate: '45deg' }] }} />
      </View>
      <View style={{ flex: 1 }}>
        <View pointerEvents="none" style={{ position: 'absolute', top: 10, left: 10, right: 10, bottom: 10, borderWidth: 1, borderColor: colors.mesa.orla, borderRadius: radius.s }} />
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', opacity: 0.09 }}>
          <Svg width={120} height={120} viewBox="0 0 24 24"><Path d="M12 0 14.6 9.4 24 12 14.6 14.6 12 24 9.4 14.6 0 12 9.4 9.4Z" fill={colors.superficie.marca} /></Svg>
        </View>
        {motor === null ? <Mesa2D dados={dados2d} /> : (
          <MesaGL tema={tema} feltro={colors.mesa.feltro} limite={limite} compacto={compacto}
            cores={{ luz: colors.mesa.luz, sombra: colors.mesa.sombra, dado: colors.dado }}
            reduzirMovimento={() => reduzirMovimento}
            aoAgarrar={pedir} aoAssentar={assentou} aoErro={falhou} aoEstado={aoEstado} aoPronto={aoPronto} desativada={!podeLancar || !plano?.length}
            rotulo={plano?.length ? `Mesa: lançar ${textoMao}` : 'Mesa vazia: escolhe os dados em baixo'} />
        )}
      </View>
    </View>
  );

  const compor = (
    <View style={{ gap: spacing.s }}>
      <Prateleira contar={(l) => quantos(expressao, l)} onJuntar={(l, d) => mudarExpressao(juntar(expressao, l, d))} bloqueada={!!testeMesa || ocupado} />
      <View style={{ flexDirection: 'row', gap: spacing.xs, alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <TextField label="Expressão" placeholder={testeMesa ? 'Definido pela ficha' : 'Ex.: 2d6+1d8+3'} autoCapitalize="none" autoCorrect={false}
            editable={!testeMesa} value={testeMesa ? '' : expressao} onChangeText={mudarExpressao}
            error={erroCampo ?? erroExpressao ?? undefined} onSubmitEditing={() => void lancar()} returnKeyType="go" />
        </View>
        <View accessibilityRole="adjustable" accessibilityLabel={`Modificador ${mod >= 0 ? `mais ${mod}` : `menos ${-mod}`}`}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => !testeMesa && mudarExpressao(modificar(expressao, e.nativeEvent.actionName === 'increment' ? 1 : -1))}
          style={{ flexDirection: 'row', alignItems: 'center', height: 50, marginTop: 22, borderRadius: radius.pill, backgroundColor: colors.superficie.campo, opacity: testeMesa ? 0.35 : 1 }}>
          <Pressable disabled={!!testeMesa} onPress={() => mudarExpressao(modificar(expressao, -1))} accessibilityRole="button" accessibilityLabel="Menos um no modificador"
            style={{ width: 44, height: 50, alignItems: 'center', justifyContent: 'center' }}>
            <Minus size={18} color={colors.icone.marca} />
          </Pressable>
          <Text variant="corpo/l" align="center" style={{ minWidth: 36, fontFamily: fonts.textoBold }}>{mod >= 0 ? `+${mod}` : `−${-mod}`}</Text>
          <Pressable disabled={!!testeMesa} onPress={() => mudarExpressao(modificar(expressao, 1))} accessibilityRole="button" accessibilityLabel="Mais um no modificador"
            style={{ width: 44, height: 50, alignItems: 'center', justifyContent: 'center' }}>
            <Plus size={18} color={colors.icone.marca} />
          </Pressable>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.xs, alignItems: 'center' }}>
        <IconButton Icon={Bookmark} label="Guardar como fórmula" size={50} disabled={!!testeMesa || !plano?.length}
          onPress={() => { setNomeFormula(''); guardar.reset(); setAGuardar(true); }} />
        <IconButton Icon={X} label="Tirar os dados da mesa" size={50} disabled={!!testeMesa || ocupado} onPress={limpar} />
        <View style={{ flex: 1 }}>
          <Button label="Lançar" size="m" disabled={!podeLancar || motor === undefined} loading={estado === 'a-espera' && !plano?.length} onPress={() => void lancar()} />
        </View>
      </View>
      {largo && Platform.OS === 'web' ? (
        <Text variant="corpo/xs" tone="secundario">Enter lança · Esc limpa · arrasta na mesa para atirar</Text>
      ) : null}
    </View>
  );

  const anuncioVisivel = (
    // Região viva para o leitor de ecrã (no Android e na web; no iOS usa-se o announceForAccessibility).
    <Text accessibilityLiveRegion="assertive" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 }}>{lido}</Text>
  );

  const principal = (
    <View style={{ gap: spacing.m, flex: largo ? 1 : undefined, paddingBottom: spacing.l }}>
      <Header title="Dados" meta="A tua mesa"
        right={compacto ? <IconButton Icon={History} label="Histórico e fórmulas" onPress={() => setRegistoAberto(true)} /> : undefined} />
      {mesa}
      {compor}
      {anuncioVisivel}
    </View>
  );

  return (
    <Screen largura="total" divisor={false}>
      {largo ? (
        <View style={{ flex: 1, flexDirection: 'row', gap: spacing.l }}>
          <View style={{ flex: 1, maxWidth: 1040 }}>{principal}</View>
          <View style={{ width: 360, paddingLeft: spacing.l, borderLeftWidth: 1, borderLeftColor: colors.borda.subtil, paddingTop: spacing.m, gap: spacing.m }}>
            <Text variant="nome/m" accessibilityRole="header">Registo</Text>
            <Registo onEscolher={mudarExpressao} bloqueado={!!testeMesa || ocupado} />
          </View>
        </View>
      ) : (
        <ScrollView scrollEnabled={!ocupado} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {principal}
          {classe === 'medio' ? (
            <View style={{ height: 480, gap: spacing.s, paddingBottom: spacing.l }}>
              <Text variant="nome/m" accessibilityRole="header">Registo</Text>
              <Registo onEscolher={mudarExpressao} bloqueado={!!testeMesa || ocupado} />
            </View>
          ) : null}
        </ScrollView>
      )}

      <Sheet visible={registoAberto} title="Registo" posicao="fundo" onClose={() => setRegistoAberto(false)}>
        <View style={{ height: Math.min(520, height * 0.6) }}>
          <Registo onEscolher={(e) => { mudarExpressao(e); setRegistoAberto(false); }} bloqueado={!!testeMesa || ocupado} />
        </View>
      </Sheet>

      <Sheet visible={aGuardar} title="Guardar fórmula" onClose={() => setAGuardar(false)}>
        <Text variant="corpo/m" tone="secundario" align="center">{bonito(expressao)}</Text>
        <TextField label="Nome" placeholder="Ex.: Espada longa · dano" maxLength={80} value={nomeFormula} onChangeText={setNomeFormula} autoFocus
          error={erroDe(guardar.error)} />
        <Button label="Guardar" size="m" disabled={!nomeFormula.trim()} loading={guardar.isPending}
          onPress={() => guardar.mutate({ name: nomeFormula.trim(), versions: { Normal: expressao.replace(/\s/g, '') } }, { onSuccess: () => setAGuardar(false) })} />
      </Sheet>
    </Screen>
  );
}
