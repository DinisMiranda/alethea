import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Check, ChevronLeft, ChevronRight, Lock } from 'lucide-react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { ArcCard } from '@/components/ArcCard';
import { EscolherArte } from '@/components/EscolherArte';
import { AtributosFicha } from '@/components/ficha/Atributos';
import { Marcas } from '@/components/ficha/Recursos';
import { Hexagono } from '@/components/Hexagono';
import { Button, ChipRow, ListRow, Radio, Rotulo, Segmented, Text, TextField } from '@/components/ui';
import { opcaoDe, periciasDoPasso, recursosDoRascunho, fichaDoRascunho, type Rascunho } from '@/lib/assistente/passos';
import type { Sistema } from '@/lib/sistemas';
import * as dnd from '@/lib/sistemas/dnd5e/regras';
import * as ordemR from '@/lib/sistemas/ordem/regras';
import { MODELOS, type Modelo } from '@/lib/sistemas/vtm5/regras';
import { useTheme } from '@/theme';
import { estado } from '@/lib/estadoAcessivel';

export type PassoProps = { sistema: Sistema; r: Rascunho; mudar: (m: Partial<Rascunho>) => void };

/** 1 · Nome, conceito e retrato. */
export function PassoIdentidade({ r, mudar }: PassoProps) {
  const [arte, setArte] = useState(false);
  return (
    <View style={{ gap: spacing.m }}>
      <View style={{ alignItems: 'center', gap: spacing.xs }}>
        <ArcCard star showName={false} title={r.nome || '?'} imageUrl={r.retrato} width={110} onPress={() => setArte(true)} />
        <Button label={r.retrato ? 'Mudar retrato' : 'Escolher retrato'} variant="suave" size="m" onPress={() => setArte(true)} />
      </View>
      <TextField label="Nome" placeholder="Como se chama?" value={r.nome} onChangeText={(nome) => mudar({ nome })} maxLength={60} />
      <TextField label="Conceito" placeholder="Numa frase: quem é e o que quer" value={r.conceito} onChangeText={(conceito) => mudar({ conceito })} maxLength={200} />
      <EscolherArte tipo="retratos" visible={arte} valor={r.retrato} onEscolher={(retrato) => mudar({ retrato })} onClose={() => setArte(false)} />
    </View>
  );
}

/** 2 · Uma escolha do catálogo (origem, classe, clã…): cartões com os detalhes da escolhida. */
export function PassoEscolha({ sistema, r, mudar, escolha }: PassoProps & { escolha: string }) {
  const { colors } = useTheme();
  const e = sistema.escolhas.find((x) => x.id === escolha);
  if (!e) return null;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={e.titulo} style={{ gap: spacing.xs }}>
      {e.opcoes.map((o) => {
        const sel = r.escolhas[escolha] === o.id;
        return (
          <Pressable key={o.id} accessibilityRole="radio" {...estado({ checked: sel })} accessibilityLabel={`${o.nome}. ${o.descricao}`}
            onPress={() => sel ? undefined : mudar({ escolhas: { ...r.escolhas, [escolha]: o.id }, ...(escolha === 'antecedente' ? { aumentos: {} } : {}), ...(escolha === 'classe' || escolha === 'antecedente' || escolha === 'origem' ? { pericias: [], pares: [] } : {}) })}
            style={({ pressed }) => ({
              padding: spacing.s, gap: spacing.xxs, borderRadius: radius.l, backgroundColor: colors.superficie.cartao,
              borderWidth: sel ? 2 : 1, borderColor: sel ? colors.borda.marca : colors.borda.subtil, opacity: pressed ? 0.8 : 1,
            })}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s }}>
              <Text variant="nome/s" style={{ flex: 1 }}>{o.nome}</Text>
              <Radio selected={sel} />
            </View>
            <Text variant="corpo/s" tone="secundario">{o.descricao}</Text>
            {sel ? [...(o.pericias?.length ? [`Perícias: ${o.pericias.join(', ')}`] : []), ...(o.detalhes ?? [])].map((d) => (
              <View key={d} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                <View style={{ width: 6, height: 6, transform: [{ rotate: '45deg' }], backgroundColor: colors.borda.marca }} />
                <Text variant="corpo/s" style={{ flex: 1 }}>{d}</Text>
              </View>
            )) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Botão ‹ ou › redondo de 44, com rótulo "Subir Agilidade". */
function Seta({ dir, label, disabled, onPress }: { dir: 'menos' | 'mais'; label: string; disabled: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const Icon = dir === 'menos' ? ChevronLeft : ChevronRight;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} {...estado({ disabled })} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.3 : pressed ? 0.6 : 1 })}>
      <Icon size={22} color={colors.icone.marca} />
    </Pressable>
  );
}

/** 3 · Ordem: distribuir pontos com ‹ › à volta de um hexágono. */
export function AtributosOrdem({ sistema, r, mudar }: PassoProps) {
  const a = r.atributos as ordemR.AtributosOrdem;
  const resto = ordemR.pontosRestantes(a);
  const zeros = Object.values(a).filter((v) => v === 0).length;
  return (
    <View style={{ gap: spacing.xs }}>
      <Rotulo accessibilityLiveRegion="polite">Pontos restantes: {resto}</Rotulo>
      {sistema.atributos.map((at) => {
        const v = a[at.id as keyof ordemR.AtributosOrdem] ?? 0;
        return (
          <View key={at.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <View style={{ flex: 1 }}>
              <Text variant="corpo/m" style={{ fontFamily: fonts.textoBold }}>{at.nome}</Text>
              <Text variant="corpo/xs" tone="secundario" numberOfLines={2}>{at.descricao}</Text>
            </View>
            <Seta dir="menos" label={`Baixar ${at.nome}`} disabled={v <= 0 || (v === 1 && zeros > 0)} onPress={() => mudar({ atributos: { ...a, [at.id]: v - 1 } })} />
            <View accessibilityLabel={`${at.nome}: ${v}`}><Hexagono value={v} size={52} /></View>
            <Seta dir="mais" label={`Subir ${at.nome}`} disabled={v >= 3 || resto <= 0} onPress={() => mudar({ atributos: { ...a, [at.id]: v + 1 } })} />
          </View>
        );
      })}
    </View>
  );
}

const sinal = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '+0');
const d6 = () => 1 + Math.floor(Math.random() * 6);
const lancar4d6 = () => { const d = [d6(), d6(), d6(), d6()].sort((x, y) => y - x); return d[0] + d[1] + d[2]; };

/** 4 · D&D: matriz, compra por pontos ou dados. */
export function AtributosDnd({ sistema, r, mudar }: PassoProps) {
  const { colors } = useTheme();
  const geracao = r.geracao ?? 'matriz';
  const [ativo, setAtivo] = useState<string>(dnd.ATRIBUTOS[0]);
  const a = r.atributos;
  const trocarGeracao = (g: dnd.Geracao) => g !== geracao &&
    mudar({ geracao: g, aumentos: {}, atributos: g === 'compra' ? Object.fromEntries(dnd.ATRIBUTOS.map((x) => [x, 8])) : {} });

  const porValor = (v: number) => {
    // Pôr um valor da matriz no atributo ativo; se já estava noutro, troca.
    const outro = Object.entries(a).find(([k, x]) => x === v && k !== ativo)?.[0];
    const novo = { ...a, [ativo]: v };
    if (outro) { if (a[ativo] !== undefined) novo[outro] = a[ativo]; else delete novo[outro]; }
    mudar({ atributos: novo });
    const seguinte = dnd.ATRIBUTOS.find((x) => novo[x] === undefined);
    if (seguinte) setAtivo(seguinte);
  };
  const custo = geracao === 'compra' ? dnd.custoCompra(a) : 0;

  return (
    <View style={{ gap: spacing.s }}>
      <Segmented<dnd.Geracao> variant="contido" label="Como gerar" value={geracao} onChange={trocarGeracao}
        options={[{ value: 'matriz', label: 'Matriz' }, { value: 'compra', label: 'Compra' }, { value: 'dados', label: 'Dados' }]} />
      {geracao === 'matriz' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, justifyContent: 'center' }}>
          {dnd.MATRIZ_PADRAO.map((v) => {
            const usado = Object.values(a).includes(v);
            return (
              <Pressable key={v} accessibilityRole="button" accessibilityLabel={`Pôr ${v} em ${ativo}${usado ? ', já usado' : ''}`} onPress={() => porValor(v)}
                style={({ pressed }) => ({ width: 48, height: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center',
                  borderWidth: 1, borderColor: colors.borda.marca, opacity: usado ? 0.35 : pressed ? 0.7 : 1 })}>
                <Text variant="corpo/l" tone="marca" style={{ fontFamily: fonts.textoBold }}>{v}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {geracao === 'compra' ? <Rotulo accessibilityLiveRegion="polite">{dnd.PONTOS_COMPRA} pontos · {dnd.PONTOS_COMPRA - custo} por gastar</Rotulo> : null}
      {dnd.ATRIBUTOS.map((id) => {
        const at = sistema.atributos.find((x) => x.id === id);
        const v = a[id];
        const sel = geracao === 'matriz' && ativo === id;
        return (
          <Pressable key={id} disabled={geracao !== 'matriz'} onPress={() => setAtivo(id)}
            accessibilityRole={geracao === 'matriz' ? 'radio' : undefined} {...estado(geracao === 'matriz' ? { checked: sel } : undefined)}
            accessibilityLabel={`${at?.nome ?? id}: ${v ?? 'sem valor'}${v !== undefined ? `, modificador ${sinal(dnd.modificador(v))}` : ''}`}
            style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: spacing.s, paddingHorizontal: spacing.xs, borderRadius: radius.s,
              borderWidth: 1, borderColor: sel ? colors.borda.marca : 'transparent' }}>
            <View style={{ flex: 1 }}>
              <Text variant="corpo/m" style={{ fontFamily: fonts.textoBold }}>{id}</Text>
              <Text variant="corpo/xs" tone="secundario" numberOfLines={1}>{at?.nome}</Text>
            </View>
            {geracao === 'compra' ? (
              <Seta dir="menos" label={`Baixar ${id}`} disabled={(v ?? 8) <= 8} onPress={() => mudar({ atributos: { ...a, [id]: (v ?? 8) - 1 } })} />
            ) : null}
            <Text variant="corpo/l" style={{ fontFamily: fonts.textoBold, minWidth: 28, textAlign: 'center' }}>{v ?? '—'}</Text>
            {geracao === 'compra' ? (
              <Seta dir="mais" label={`Subir ${id}`} disabled={(v ?? 8) >= 15 || dnd.custoCompra({ ...a, [id]: (v ?? 8) + 1 }) > dnd.PONTOS_COMPRA}
                onPress={() => mudar({ atributos: { ...a, [id]: (v ?? 8) + 1 } })} />
            ) : null}
            {geracao === 'dados' ? (
              <Button label={v === undefined ? 'Lançar 4d6' : 'Outra vez'} accessibilityLabel={`Lançar 4d6 para ${id}, fica com os 3 maiores`} variant="contorno" size="m"
                onPress={() => mudar({ atributos: { ...a, [id]: lancar4d6() } })} />
            ) : null}
            <Text variant="corpo/s" tone="marca" style={{ minWidth: 30, textAlign: 'right' }}>{v !== undefined ? sinal(dnd.modificador(v)) : ''}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** 5 · D&D: aumentos do antecedente. */
export function AumentosDnd({ sistema, r, mudar }: PassoProps) {
  const ant = opcaoDe(sistema, 'antecedente', r);
  const permitidos = ant?.aumentos ?? [];
  const aum = r.aumentos ?? {};
  const forma = permitidos.length && permitidos.every((p) => aum[p] === 1) ? 'tres' : 'doisum';
  const mudarForma = (f: 'doisum' | 'tres') => f !== forma && mudar({ aumentos: f === 'tres' ? Object.fromEntries(permitidos.map((p) => [p, 1])) : {} });
  return (
    <View style={{ gap: spacing.s }}>
      <Text variant="corpo/s" tone="secundario">{ant ? `${ant.nome}: ${permitidos.join(', ')}` : 'Escolhe primeiro um antecedente.'}</Text>
      <Segmented<'doisum' | 'tres'> variant="contido" label="Forma dos aumentos" value={forma} onChange={mudarForma}
        options={[{ value: 'doisum', label: '+2 e +1' }, { value: 'tres', label: '+1 em três' }]} />
      {permitidos.map((id) => {
        const base = r.atributos[id] ?? 8;
        const extra = aum[id] ?? 0;
        return (
          <View key={id} style={{ gap: spacing.xxs }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.s }}>
              <Text variant="corpo/m" style={{ fontFamily: fonts.textoBold, flex: 1 }}>{sistema.atributos.find((x) => x.id === id)?.nome ?? id}</Text>
              <Text variant="corpo/m" tone="marca">{base} → {base + extra} ({sinal(dnd.modificador(base + extra))})</Text>
            </View>
            {forma === 'doisum' ? (
              <ChipRow value={String(extra)} onChange={(v) => {
                const n = Number(v);
                // Só um +2 e um +1: dar o mesmo valor a outro atributo tira-o do anterior.
                const novo = Object.fromEntries(Object.entries(aum).filter(([k, x]) => k !== id && x !== n));
                mudar({ aumentos: n ? { ...novo, [id]: n } : novo });
              }} options={[{ value: '0', label: '+0' }, { value: '1', label: '+1' }, { value: '2', label: '+2' }]} />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const RESTO_VTM = { 4: 1, 3: 3, 2: 4, 1: 1 } as Record<number, number>;
const porExtenso = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];

/** Régua "Por pôr": as fichas que faltam (cheias) e as já postas (contorno). */
function Regua({ alvo, valores }: { alvo: Record<number, number>; valores: number[] }) {
  const { colors } = useTheme();
  const usados = valores.reduce<Record<number, number>>((c, v) => ({ ...c, [v]: (c[v] ?? 0) + 1 }), {});
  const niveis = Object.keys(alvo).map(Number).sort((x, y) => y - x);
  const faltam = niveis.map((n) => [n, Math.max(0, alvo[n] - (usados[n] ?? 0))] as const).filter(([, f]) => f > 0);
  const lido = faltam.length ? `Falta pôr: ${faltam.map(([n, f]) => `${porExtenso[f] ?? f} ${n}`).join(', ')}` : 'Tudo posto';
  return (
    <View accessible accessibilityLabel={lido} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs }}>
      <Rotulo>Por pôr</Rotulo>
      {niveis.flatMap((n) => Array.from({ length: alvo[n] }, (_, i) => {
        const posto = i < (usados[n] ?? 0);
        return (
          <View key={`${n}-${i}`} style={{ width: 26, height: 26, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', borderWidth: 1,
            borderStyle: posto ? 'dashed' : 'solid', borderColor: colors.borda.marca, backgroundColor: posto ? 'transparent' : colors.superficie.marca }}>
            <Text variant="corpo/xs" tone={posto ? 'secundario' : 'sobreMarca'} style={{ fontFamily: fonts.textoBold }}>{n}</Text>
          </View>
        );
      }))}
    </View>
  );
}

/** Linha com cinco pontos tocáveis: tocar no 3.º põe 3; tocar no valor atual baixa um. */
function PontosTocaveis({ nome, valor, min, onChange }: { nome: string; valor: number; min: number; onChange: (v: number) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row' }} accessibilityRole="adjustable" accessibilityLabel={nome} accessibilityValue={{ min, max: 5, now: valor }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onChange(Math.max(min, Math.min(5, valor + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} onPress={() => onChange(n === valor ? Math.max(min, n - 1) : n)} importantForAccessibility="no" accessibilityElementsHidden
          hitSlop={{ left: 9, right: 9 }} style={{ width: 26, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 14, height: 14, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.borda.marca,
            backgroundColor: n <= valor ? colors.superficie.marca : 'transparent' }} />
        </Pressable>
      ))}
    </View>
  );
}

/** 6 · Vampiro: atributos 4/3/3/3/2/2/2/2/1. */
export function AtributosVampiro({ sistema, r, mudar }: PassoProps) {
  const grupos = [['Físicos', 0], ['Sociais', 3], ['Mentais', 6]] as const;
  return (
    <View style={{ gap: spacing.s }}>
      <Regua alvo={RESTO_VTM} valores={sistema.atributos.map((a) => r.atributos[a.id] ?? 1)} />
      {grupos.map(([titulo, i]) => (
        <View key={titulo}>
          <Rotulo>{titulo}</Rotulo>
          {sistema.atributos.slice(i, i + 3).map((a) => (
            <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s }}>
              <Text variant="corpo/m" style={{ flex: 1 }}>{a.nome}</Text>
              <PontosTocaveis nome={a.nome} valor={r.atributos[a.id] ?? 1} min={1} onChange={(v) => mudar({ atributos: { ...r.atributos, [a.id]: v } })} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const descricaoModelo = (m: Modelo) =>
  Object.entries(MODELOS[m].pontos).sort((a, b) => +b[0] - +a[0]).map(([v, n]) => `${porExtenso[n] ?? n} a ${v}`).join(', ');

/** 7 · Vampiro: modelo de perícias e pontos. */
export function PericiasVampiro({ sistema, r, mudar }: PassoProps) {
  const modelo = r.modelo ?? 'equilibrado';
  const pontos = r.pontosPericias ?? {};
  return (
    <View style={{ gap: spacing.s }}>
      <View accessibilityRole="radiogroup" accessibilityLabel="Modelo de perícias">
        {(Object.keys(MODELOS) as Modelo[]).map((m) => (
          <ListRow key={m} title={MODELOS[m].nome} subtitle={descricaoModelo(m)} accessibilityRole="radio" accessibilityState={{ checked: modelo === m }}
            right={<Radio selected={modelo === m} />} onPress={() => mudar({ modelo: m })} />
        ))}
      </View>
      <Regua alvo={MODELOS[modelo].pontos} valores={Object.values(pontos).filter((v) => v > 0)} />
      {sistema.pericias.map((p) => (
        <View key={p.nome} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s }}>
          <Text variant="corpo/m" style={{ flex: 1 }} numberOfLines={1}>{p.nome} <Text variant="corpo/xs" tone="secundario">{p.atributo}</Text></Text>
          <PontosTocaveis nome={p.nome} valor={pontos[p.nome] ?? 0} min={0} onChange={(v) => mudar({ pontosPericias: { ...pontos, [p.nome]: v } })} />
        </View>
      ))}
    </View>
  );
}

/** Caixa de perícia: marcada, trancada (vem de uma escolha) ou desativada (já tens as N). */
function CaixaPericia({ nome, meta, marcada, trancada, desativada, onPress }: { nome: string; meta?: string; marcada: boolean; trancada?: boolean; desativada?: boolean; onPress?: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="checkbox" {...estado({ checked: marcada, disabled: trancada || desativada })} accessibilityLabel={`${nome}${meta ? `, ${meta}` : ''}`}
      disabled={trancada || desativada} onPress={onPress}
      style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.s, opacity: desativada ? 0.5 : 1,
        borderBottomWidth: 1, borderBottomColor: colors.borda.subtil }}>
      <View style={{ width: 22, height: 22, borderRadius: radius.s / 2, borderWidth: 1.5, borderColor: colors.borda.marca, alignItems: 'center', justifyContent: 'center',
        backgroundColor: marcada ? colors.superficie.marca : 'transparent' }}>
        {trancada ? <Lock size={12} color={colors.texto.sobreMarca} /> : marcada ? <Check size={14} color={colors.texto.sobreMarca} /> : null}
      </View>
      <Text variant="corpo/m" style={{ flex: 1 }}>{nome}</Text>
      {meta ? <Text variant="corpo/xs" tone="marca">{meta}</Text> : null}
    </Pressable>
  );
}

/** 8 · Ordem e D&D: as que vêm das escolhas e as N à escolha. */
export function PericiasEscolher({ sistema, r, mudar }: PassoProps) {
  const p = periciasDoPasso(r, sistema);
  const fixas = new Set([...p.fixas.map((f) => f.nome), ...p.pares.flat()]);
  const lista = (p.de ?? sistema.pericias.map((x) => x.nome)).filter((n) => !fixas.has(n));
  const cheio = r.pericias.length >= p.quantas;
  const alternar = (n: string) => mudar({ pericias: r.pericias.includes(n) ? r.pericias.filter((x) => x !== n) : [...r.pericias, n] });
  return (
    <View style={{ gap: spacing.s }}>
      {p.fixas.length ? (
        <View>
          <Rotulo>Já treinadas</Rotulo>
          {p.fixas.map((f) => <CaixaPericia key={f.nome} nome={f.nome} meta={f.de} marcada trancada />)}
        </View>
      ) : null}
      {p.pares.map(([a, b]) => (
        <View key={a} style={{ gap: spacing.xxs }}>
          <Rotulo>{a} ou {b}</Rotulo>
          <ChipRow value={r.pares?.find((x) => x === a || x === b) ?? ''} onChange={(v) => mudar({ pares: [...(r.pares ?? []).filter((x) => x !== a && x !== b), v] })}
            options={[{ value: a, label: a }, { value: b, label: b }]} />
        </View>
      ))}
      <View>
        <Rotulo accessibilityLiveRegion="polite">À escolha · {r.pericias.length} de {p.quantas}</Rotulo>
        {cheio && p.quantas ? <Text variant="corpo/xs" tone="secundario">Desmarca uma para trocar.</Text> : null}
        {lista.map((n) => {
          const marcada = r.pericias.includes(n);
          return <CaixaPericia key={n} nome={n} meta={sistema.pericias.find((x) => x.nome === n)?.atributo} marcada={marcada} desativada={!marcada && cheio} onPress={() => alternar(n)} />;
        })}
      </View>
    </View>
  );
}

/** 9 · Recursos calculados, só leitura, com a fórmula. */
export function PassoRecursos({ sistema, r }: PassoProps) {
  const { colors } = useTheme();
  return (
    <View>
      {recursosDoRascunho(r, sistema).map((x) => {
        const cat = sistema.recursos.find((c) => c.chave === x.chave);
        return (
          <View key={x.chave} accessible accessibilityLabel={`${cat?.nome ?? x.chave}: ${x.valor.maximo}, ${x.formula}`}
            style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: spacing.s, borderBottomWidth: 1, borderBottomColor: colors.borda.subtil }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="corpo/m" style={{ fontFamily: fonts.textoSemiBold }}>{cat?.nome ?? x.chave}</Text>
              <Text variant="legenda" tone="secundario">{x.formula}</Text>
            </View>
            {x.chave === 'fome' || x.chave === 'humanidade' ? (
              <Marcas forma={x.chave === 'fome' ? 'quadrados' : 'pontos'} atual={x.valor.atual} maximo={x.valor.maximo} chave={x.chave} />
            ) : <Text variant="numero/m" tone="marca">{x.valor.maximo}</Text>}
          </View>
        );
      })}
    </View>
  );
}

/** 10 · Resumo, na notação do sistema (igual à ficha). */
export function PassoResumo({ sistema, r, erro }: PassoProps & { erro?: string }) {
  const f = fichaDoRascunho(r, sistema);
  const escolhas = sistema.escolhas.map((e) => opcaoDe(sistema, e.id, r)?.nome).filter(Boolean).join(' · ');
  return (
    <View style={{ gap: spacing.m }}>
      <View style={{ alignItems: 'center', gap: spacing.xs }}>
        <ArcCard star showName={false} title={r.nome || '?'} imageUrl={r.retrato} width={110} />
        <Text variant="titulo/m" align="center" style={{ fontFamily: fonts.goticaSemiBold }}>{r.nome}</Text>
        <Text variant="corpo/s" tone="secundario" align="center">{escolhas}</Text>
        {r.conceito ? <Text variant="corpo/s" align="center">{r.conceito}</Text> : null}
      </View>
      <AtributosFicha sistema={sistema} atributos={f.attributes} />
      <View style={{ gap: spacing.xxs }}>
        <Rotulo>Perícias</Rotulo>
        <Text variant="corpo/s">{f.skills.map((s) => (sistema.id === 'vtm5' ? `${s.nome} ${s.bonus}` : s.nome)).join(' · ') || 'Nenhuma'}</Text>
      </View>
      <View style={{ gap: spacing.xxs }}>
        <Rotulo>Recursos</Rotulo>
        <Text variant="corpo/s">{recursosDoRascunho(r, sistema).map((x) => `${sistema.recursos.find((c) => c.chave === x.chave)?.nome ?? x.chave} ${x.valor.maximo}`).join(' · ')}</Text>
      </View>
      {erro ? <Text variant="corpo/s" tone="perigo" accessibilityLiveRegion="polite">{erro}</Text> : null}
    </View>
  );
}
