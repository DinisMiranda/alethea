import type { PropsWithChildren, ReactNode } from 'react';
import { View } from 'react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { BarraProgresso, Text } from '@/components/ui';
import { aJogar, aSeguir, resumoCombate, textoVida } from '@/lib/combate';
import { textoGrau } from '@/lib/ficha';
import { janela, membrosDaMesa, tituloDado } from '@/lib/tv';
import type { Combate, Combatente, DadoTv, MesaTv, OpcoesTv } from '@/lib/types';
import { useTheme } from '@/theme';

/** Ecrãs da TV (Figma 698:20332 a 698:20453), desenhados num palco de 960 × 540 que depois cresce até encher a TV. */

const MARGEM = spacing.xxl;

/** Marca à esquerda, estado à direita e o filete por baixo. */
export function MolduraTv({ estado, children }: PropsWithChildren<{ estado: string }>) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, paddingHorizontal: MARGEM, paddingTop: spacing.l, paddingBottom: spacing.l }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.borda.subtil }}>
        <Text variant="titulo/s" tone="marca" accessibilityLabel="Alethea">ALETHEA</Text>
        <Text variant="corpo/s" tone="secundario" numberOfLines={1} style={{ textTransform: 'uppercase', flexShrink: 1 }}>{estado}</Text>
      </View>
      <View style={{ flex: 1, paddingTop: spacing.m }}>{children}</View>
    </View>
  );
}

const Titulo = ({ children }: { children: ReactNode }) => (
  <Text variant="display/m" numberOfLines={1} accessibilityRole="header" style={{ fontFamily: fonts.goticaSemiBold }}>{children}</Text>
);

/** T1 · Ligar à mesa: o código que o mestre escreve na app. */
export function LigacaoTv({ codigo }: { codigo: string | null }) {
  const { colors } = useTheme();
  const caixa = { borderWidth: 1, borderRadius: radius.m, backgroundColor: colors.superficie.cartao };
  return (
    <View style={{ flex: 1, flexDirection: 'row', gap: spacing.xxl }}>
      <View style={{ flex: 1, gap: spacing.s }}>
        <Titulo>Ligar à mesa</Titulo>
        <Text variant="corpo/l" tone="secundario">No telemóvel do mestre, abre a campanha e escreve este código.</Text>
        <Text variant="titulo/xs" tone="marca" style={{ marginTop: spacing.m, textTransform: 'uppercase' }}>Código de ligação</Text>
        <View accessible accessibilityLiveRegion="polite" accessibilityLabel={codigo ? `Código ${codigo.split('').join(' ')}` : 'A pedir o código'} style={{ flexDirection: 'row', gap: spacing.m }}>
          {Array.from({ length: 4 }, (_, i) => (
            <View key={i} style={{ ...caixa, width: 104, height: 116, borderColor: colors.borda.marca, alignItems: 'center', justifyContent: 'center' }}>
              {/* A Grenze Gotisch assenta baixo na linha: sem este acerto o algarismo parece descaído. */}
              <Text variant="numero/l" style={{ fontFamily: fonts.goticaSemiBold, marginTop: -spacing.s }}>{codigo?.[i] ?? ''}</Text>
            </View>
          ))}
        </View>
        <Text variant="titulo/xs" tone="secundario" style={{ marginTop: spacing.m }}>{codigo ? 'À espera da confirmação do telemóvel…' : 'A pedir o código…'}</Text>
      </View>
      <View style={{ ...caixa, width: 277, borderColor: colors.borda.subtil, padding: spacing.l, gap: spacing.l, alignSelf: 'center' }}>
        {['Abre a tua campanha', 'Toca em Ligar à TV', 'Escreve o código'].map((t, i) => <Text key={t} variant="corpo/l">{`${i + 1}. ${t}`}</Text>)}
      </View>
    </View>
  );
}

/** T2 · Mesa em espera: ligada, mas sem combate. */
export function EsperaTv({ mesa, aPreparar }: { mesa: MesaTv; aPreparar: boolean }) {
  const { colors } = useTheme();
  const membros = membrosDaMesa(mesa.membros);
  const visiveis = membros.slice(0, 5);
  return (
    <View style={{ flex: 1, gap: spacing.s }}>
      <Titulo>{mesa.nome}</Titulo>
      <Text variant="titulo/s" tone="secundario" style={{ fontFamily: fonts.textoSemiBold }}>{mesa.sistema}</Text>
      <View style={{ flex: 1, borderRadius: radius.m, borderWidth: 1, borderColor: colors.borda.subtil, backgroundColor: colors.superficie.cartao, overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end' }}>
        {/* O cenário do Figma: a lua por trás de um pórtico. */}
        <View style={{ position: 'absolute', top: spacing.l, width: 116, height: 116, borderRadius: radius.pill, backgroundColor: colors.superficie.destaque }} />
        <View style={{ position: 'absolute', top: spacing.xxl, bottom: spacing.xl, left: 82, right: 82, borderColor: colors.superficie.marca, borderTopWidth: 28, borderLeftWidth: 56, borderRightWidth: 56, borderTopLeftRadius: radius.s, borderTopRightRadius: radius.s }} />
        <Text variant="titulo/s" align="center" style={{ marginBottom: spacing.xxl }}>{aPreparar ? 'O mestre prepara o combate' : 'A aventura começa em breve'}</Text>
      </View>
      <Text variant="corpo/s" tone="marca" style={{ fontFamily: fonts.textoSemiBold, textTransform: 'uppercase' }}>Na mesa</Text>
      <View style={{ flexDirection: 'row', gap: spacing.m }}>
        {visiveis.map((m, i) => (
          <View key={`${m.nome}-${i}`} style={{ flex: 1, maxWidth: 196, height: 38, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borda.subtil, backgroundColor: colors.superficie.cartao, justifyContent: 'center', paddingHorizontal: spacing.m }}>
            <Text variant="corpo/m" numberOfLines={1}>{m.papel === 'mestre' ? `${m.nome} (mestre)` : m.nome}</Text>
          </View>
        ))}
        {membros.length > visiveis.length ? <Text variant="corpo/m" tone="secundario" style={{ alignSelf: 'center' }}>{`+${membros.length - visiveis.length}`}</Text> : null}
      </View>
    </View>
  );
}

const LINHAS = 5;

/** T3 · Combate: a ordem de iniciativa à esquerda e quem está a jogar em grande. */
export function CombateTv({ c, opcoes }: { c: Combate; opcoes: OpcoesTv }) {
  const { colors } = useTheme();
  const { linhas, antes, depois } = janela(c, LINHAS);
  const vez = aJogar(c);
  const seguinte = aSeguir(c);
  const vida = vez ? textoVida(vez) : null;
  return (
    <View style={{ flex: 1, flexDirection: 'row', gap: spacing.l }}>
      {opcoes.iniciativa ? (
        <View style={{ width: 280, gap: spacing.xs }}>
          <Titulo>{`Ronda ${c.ronda}`}</Titulo>
          <Text variant="corpo/s" tone="secundario" style={{ textTransform: 'uppercase' }}>
            {['Iniciativa', antes ? `${antes} antes` : null, depois ? `${depois} depois` : null].filter(Boolean).join(' · ')}
          </Text>
          {linhas.map((p) => <LinhaTv key={p.id} p={p} aJogar={p.id === c.turno} />)}
        </View>
      ) : null}
      <View style={{ flex: 1, gap: spacing.s }}>
        <View style={{ flex: 1, borderRadius: radius.m, borderWidth: 1, borderColor: colors.borda.marca, backgroundColor: colors.superficie.cartao, alignItems: 'center', justifyContent: 'center', padding: spacing.l, gap: spacing.s }}>
          <Text variant="titulo/xs" tone="marca" style={{ textTransform: 'uppercase' }}>{[opcoes.iniciativa && vez ? null : `Ronda ${c.ronda}`, vez ? 'A vez de' : null].filter(Boolean).join(' · ')}</Text>
          <Text variant="numero/m" align="center" numberOfLines={2} accessibilityLiveRegion="polite" accessibilityLabel={resumoCombate(c, undefined).texto}
            style={{ fontFamily: fonts.goticaSemiBold }}>{vez?.nome ?? 'O mestre está a jogar'}</Text>
          {vez && typeof vez.pvMaximo === 'number' ? (
            <View style={{ width: 280 }}><BarraProgresso atual={vez.pvAtual ?? 0} maximo={vez.pvMaximo} label={`Vida de ${vez.nome}`} /></View>
          ) : null}
          {vida ? <Text variant="corpo/l" tone={vez?.saude === 'caido' ? 'perigo' : 'secundario'}>{vida}</Text> : null}
          {vez?.condicoes.length ? <Text variant="titulo/xs" tone="aviso" align="center">{vez.condicoes.join(' · ')}</Text> : null}
        </View>
        {opcoes.iniciativa && seguinte ? (
          <View style={{ borderRadius: radius.m, backgroundColor: colors.superficie.marca, paddingVertical: spacing.s, paddingHorizontal: spacing.l }}>
            <Text variant="titulo/s" tone="sobreMarca" numberOfLines={1}>{`A seguir: ${seguinte.nome}`}</Text>
            <Text variant="corpo/s" tone="sobreMarca" style={{ fontFamily: fonts.textoSemiBold }}>{seguinte.iniciativa != null ? `Iniciativa ${seguinte.iniciativa}` : 'Sem iniciativa'}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function LinhaTv({ p, aJogar: joga }: { p: Combatente; aJogar: boolean }) {
  const { colors } = useTheme();
  const vida = textoVida(p);
  return (
    <View style={{ height: 58, borderRadius: radius.s, borderWidth: 1, borderColor: joga ? colors.borda.marca : colors.borda.subtil, backgroundColor: colors.superficie.cartao, paddingHorizontal: spacing.s, justifyContent: 'center', gap: spacing.xxs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        <Text variant="corpo/l" tone={joga ? 'marca' : p.saude === 'caido' ? 'secundario' : 'principal'} numberOfLines={1} style={{ flexShrink: 1 }}>{p.nome}</Text>
        <Text variant="corpo/s" tone="aviso" numberOfLines={1} style={{ flex: 1, minWidth: 0 }}>{p.condicoes.join(' · ')}</Text>
        <Text variant="corpo/m" tone="secundario">{p.iniciativa ?? '–'}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s, minHeight: 17 }}>
        <View style={{ flex: 1 }}>
          {typeof p.pvMaximo === 'number' ? <BarraProgresso atual={p.pvAtual ?? 0} maximo={p.pvMaximo} label={`Vida de ${p.nome}`} /> : null}
        </View>
        {vida ? <Text variant="corpo/s" tone={p.saude === 'caido' ? 'perigo' : 'secundario'}>{vida}</Text> : null}
      </View>
    </View>
  );
}

/** T4 · Resultado da jogada, por cima do que estava. */
export function DadoTvEcra({ d }: { d: DadoTv }) {
  const { colors } = useTheme();
  const grau = textoGrau(d.grau);
  const fundo = grau?.tom === 'sucesso' ? colors.superficie.sucesso : grau?.tom === 'perigo' ? colors.superficie.perigo : grau?.tom === 'aviso' ? colors.superficie.aviso
    : grau?.tom === 'marca' ? colors.superficie.marca : colors.superficie.campo;
  return (
    <View accessible accessibilityLiveRegion="assertive" accessibilityLabel={[tituloDado(d), d.expression, `resultado ${d.total}`, grau?.texto].filter(Boolean).join(', ')}
      style={{ flex: 1, width: 460, alignSelf: 'center', borderRadius: radius.m, borderWidth: 1, borderColor: colors.borda.marca, backgroundColor: colors.superficie.cartao, alignItems: 'center', justifyContent: 'center', gap: spacing.m, padding: spacing.l }}>
      <Text variant="corpo/l" tone="marca" numberOfLines={1} style={{ borderWidth: 3, borderColor: colors.borda.marca, borderRadius: radius.pill, paddingHorizontal: spacing.m, paddingVertical: spacing.xs }}>{d.expression}</Text>
      <Text variant="numero/l" style={{ fontFamily: fonts.goticaSemiBold }}>{d.total}</Text>
      <Text variant="titulo/s" align="center" numberOfLines={2}>{tituloDado(d)}</Text>
      {grau ? (
        <View style={{ borderRadius: radius.pill, backgroundColor: fundo, paddingHorizontal: spacing.xl, paddingVertical: spacing.xs }}>
          <Text variant="titulo/s" tone={grau.tom === 'marca' ? 'sobreMarca' : 'principal'} style={{ textTransform: 'uppercase' }}>{grau.texto}</Text>
        </View>
      ) : null}
    </View>
  );
}
