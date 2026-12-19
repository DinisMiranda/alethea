import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { fonts, radius, spacing } from '@alethea/tokens';
import { Secao } from '@/components/campanha/Secao';
import { Acrescentar, EditorItem, type Edicao } from '@/components/campanha/personalizar/EditorItem';
import { GuiaEditor } from '@/components/campanha/personalizar/GuiaEditor';
import { ajusteDe, comAjuste, contagemDe, secoesDe, vazia, type DefSecao, type IdSecao, type Item } from '@/components/campanha/personalizar/secoes';
import { Button, Header, ListRow, Rotulo, Screen, SearchBar, Sheet, Text, TextField } from '@/components/ui';
import { erroDe } from '@/lib/api';
import { useCampaign, useGuardarPersonalizacao, usePersonalizacao, useReporPersonalizacao } from '@/lib/queries';
import { catalogoDe, sistemaDe, type Sistema } from '@/lib/sistemas';
import {
  assistenteDisponivel, catalogoDaCampanha, chaveNormal, comecarDoZero, diferencas, esconderItem, guardarItem, iguais, lerPersonalizacao, LIMITES,
  linhasDoEditor, mostrarItem, problemasPersonalizacao, reporItem, resumoMudancas, substituirSecao, type Ajuste, type LinhaEditor, type Personalizacao,
} from '@/lib/sistemas/personalizacao';
import type { CampaignDetail } from '@/lib/types';
import { useLayout } from '@/lib/useLayout';
import { useTheme } from '@/theme';

/**
 * Personalizar o sistema da campanha (só o mestre): mudar, esconder ou acrescentar atributos, perícias, recursos,
 * opções das escolhas, referências e guia, por cima do livro. Tudo fica num rascunho até "Guardar".
 * As mudanças da mesa marcam-se na margem (barra de revisão); o que é do livro fica sem marca.
 */
export default function Personalizar() {
  const { colors } = useTheme();
  const { id, criacao } = useLocalSearchParams<{ id: string; criacao?: string }>();
  const campanha = useCampaign(id ?? '');
  const p = usePersonalizacao(id ?? '', campanha.data?.role === 'mestre');

  if (campanha.data && campanha.data.role !== 'mestre') return <Redirect href={{ pathname: '/campanhas/[id]', params: { id: campanha.data.id } }} />;
  if (!campanha.data || !p.data) {
    const erro = campanha.isError || p.isError;
    return (
      <Screen largura="texto">
        <Header title="Personalizar o sistema" back />
        {erro ? (
          <View style={{ gap: spacing.m }}>
            <Text tone="secundario">Não foi possível abrir a personalização.</Text>
            <Button label="Tentar outra vez" variant="contorno" size="m" onPress={() => { campanha.refetch(); p.refetch(); }} />
          </View>
        ) : <ActivityIndicator color={colors.icone.marca} />}
      </Screen>
    );
  }
  const base = catalogoDe(sistemaDe(campanha.data.system));
  if (!base.atributos.length && !base.pericias.length) {
    return (
      <Screen largura="texto">
        <Header title="Personalizar o sistema" back />
        <Text tone="secundario">Este sistema ainda não tem conteúdo na Alethea para personalizar.</Text>
      </Screen>
    );
  }
  return <Editor c={campanha.data} base={base} inicial={lerPersonalizacao(p.data.personalizacao) ?? { v: 1 }} criacao={criacao === '1'} />;
}

type Confirmar = 'zero' | 'repor' | 'herdar' | null;

function Editor({ c, base, inicial, criacao }: { c: CampaignDetail; base: Sistema; inicial: Personalizacao; criacao: boolean }) {
  const { colors } = useTheme();
  const { classe } = useLayout();
  const largo = classe === 'largo';

  const [guardada, setGuardada] = useState<Personalizacao>(inicial);
  const [r, setR] = useState<Personalizacao>(inicial);
  const [secao, setSecao] = useState<IdSecao | null>(null);
  const [edicao, setEdicao] = useState<{ def: DefSecao; e: Edicao } | null>(null);
  const [confirmar, setConfirmar] = useState<Confirmar>(null);
  // A navegação que a proteção bloqueou (Voltar, gesto, separador): repete-se se o mestre decidir sair.
  const [saida, setSaida] = useState<{ repetir: () => void } | null>(null);
  // Muda quando o rascunho muda "por fora" (começar do zero, repor, voltar a herdar): o editor do guia recomeça.
  const [versao, setVersao] = useState(0);
  const guardar = useGuardarPersonalizacao(c.id);
  const repor = useReporPersonalizacao(c.id);

  const secoes = useMemo(() => secoesDe(base), [base]);
  const vista = useMemo(() => catalogoDaCampanha(base, r), [base, r]);
  const problemas = useMemo(() => problemasPersonalizacao(base, r), [base, r]);
  const d = useMemo(() => diferencas(base, r), [base, r]);
  const resumo = useMemo(() => resumoMudancas(base, r), [base, r]);
  const assistenteDesligado = base.assistente && !assistenteDisponivel(base, r);
  const sujo = !iguais(r, guardada);
  const aGuardar = guardar.isPending || repor.isPending;
  const erroGuardar = guardar.error ?? repor.error;

  // No PC a secção está sempre aberta ao lado da lista: a escolhida, a primeira com mudanças, ou Perícias.
  const mudada = (s: DefSecao) => (s.id === 'guia' ? d.guia : (() => { const k = contagemDe(d, s.id); return !!k && (k.substituida || k.novos + k.alterados + k.escondidos > 0); })());
  const ativa = secao ?? (largo ? (secoes.find(mudada)?.id ?? 'pericias') : null);
  const fixar = () => { if (largo && !secao && ativa) setSecao(ativa); };
  const defAtiva = secoes.find((s) => s.id === ativa) ?? null;

  // Sair com mudanças por guardar pede confirmação (na web, o hook também avisa ao fechar o separador).
  // Para sair de propósito: desligar a proteção e repetir a navegação bloqueada (ou navegar para outro lado).
  const [liberto, setLiberto] = useState(false);
  const desligar = usePreventRemove(sujo && !liberto, ({ repeat }) => setSaida({ repetir: repeat }));
  const sairJa = (navegar: () => void) => { setLiberto(true); desligar(); navegar(); };

  const irParaCampanha = () => router.replace({ pathname: '/campanhas/[id]', params: criacao ? { id: c.id, novo: '1' } : { id: c.id } });
  const gravar = (seguinte?: () => void) => {
    const enviado = r;
    const ok = () => { setGuardada(enviado); if (seguinte) sairJa(seguinte); };
    if (vazia(r)) repor.mutate(undefined, { onSuccess: ok });
    else guardar.mutate(r, { onSuccess: ok });
  };

  const mudarSecao = (id: IdSecao, a: Ajuste<Item> | undefined) => { fixar(); setR((x) => comAjuste(x, id, a)); };
  const mudarTexto = (campo: 'titulo' | 'notas', v: string) => setR((x) => {
    const { [campo]: _fora, ...resto } = x;
    return v.trim() ? { ...resto, [campo]: v } : resto;
  });

  const topo = (
    <View style={{ gap: spacing.m, marginBottom: spacing.l }}>
      <TextField label="Nome da variante" placeholder="Mesa da Rita" value={r.titulo ?? ''} onChangeText={(v) => mudarTexto('titulo', v)} maxLength={LIMITES.nome} />
      <TextField label="Notas para a mesa (opcional)" value={r.notas ?? ''} onChangeText={(v) => mudarTexto('notas', v)} multiline maxLength={LIMITES.notas}
        style={{ height: 100, paddingTop: spacing.s, textAlignVertical: 'top' }} />
      <Text variant="corpo/s" tone="secundario">
        {resumo ? <><Text variant="corpo/s" tone="marca" style={{ fontFamily: fonts.textoSemiBold }}>Da mesa: </Text>{resumo}</> : 'Ainda igual ao livro.'}
      </Text>
    </View>
  );

  const lista = (
    <View>
      {(['Regras', 'Escolhas na criação', 'À mesa'] as const).map((grupo) => {
        const doGrupo = secoes.filter((s) => s.grupo === grupo);
        if (!doGrupo.length) return null;
        return (
          <View key={grupo} style={{ marginBottom: spacing.l }}>
            <Rotulo>{grupo}</Rotulo>
            {doGrupo.map((s) => {
              const meta = metaDe(s, d);
              const selecionada = largo && s.id === ativa;
              return (
                <View key={s.id} style={selecionada ? { backgroundColor: colors.superficie.campo, borderRadius: radius.s } : undefined}>
                  <ListRow title={s.titulo} subtitle={subtituloSecao(s, r)} meta={meta} revisto={!!meta} chevron onPress={() => setSecao(s.id)}
                    accessibilityState={largo ? { selected: selecionada } : undefined} accessibilityLabel={`${s.titulo}${meta ? `, ${meta}` : ''}`} />
                </View>
              );
            })}
          </View>
        );
      })}
      <View style={{ gap: spacing.xs }}>
        <Button label="Começar do zero" variant="contorno" size="m" onPress={() => setConfirmar('zero')} />
        {c.personalizada ? <Button label="Repor tudo ao original" variant="contorno" size="m" onPress={() => setConfirmar('repor')} /> : null}
      </View>
    </View>
  );

  const editorSecao = defAtiva ? (
    defAtiva.id === 'guia' ? (
      <Secao titulo="Guia" contagem={d.guia ? 'Da mesa' : 'Do livro'}>
        <GuiaEditor key={versao} base={base} rascunho={r} onChange={(guia) => setR((x) => {
          const { guia: _fora, ...resto } = x;
          return guia ? { ...resto, guia } : resto;
        })} />
      </Secao>
    ) : (
      <EditorSecao key={defAtiva.id} def={defAtiva} r={r} vista={vista} colunas={largo ? 2 : 1}
        onMudar={(a) => mudarSecao(defAtiva.id, a)} onEditar={(e) => { fixar(); setEdicao({ def: defAtiva, e }); }} onHerdar={() => setConfirmar('herdar')} />
    )
  ) : null;

  const nAvisos = problemas.length;
  return (
    <Screen largura={largo ? 'lista' : 'texto'}>
      <Header title={!largo && defAtiva ? defAtiva.titulo : 'Personalizar o sistema'} back
        onVoltar={!largo && secao ? () => setSecao(null) : criacao ? irParaCampanha : undefined} />
      <Rotulo style={{ marginTop: -spacing.m, marginBottom: spacing.l }}>
        {criacao ? 'Passo extra · Personalizar' : `${c.name} · ${base.nome}`}
      </Rotulo>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: spacing.xl }} keyboardShouldPersistTaps="handled">
        {largo ? (
          <View style={{ flexDirection: 'row', gap: spacing.xl, alignItems: 'flex-start' }}>
            <View style={{ width: 320 }}>{topo}{lista}</View>
            <View style={{ flex: 1, paddingLeft: spacing.xl, borderLeftWidth: 1, borderLeftColor: colors.borda.subtil }}>{editorSecao}</View>
          </View>
        ) : defAtiva ? editorSecao : <>{topo}{lista}</>}
      </ScrollView>

      {/* Rodapé fixo: avisos, estado e Guardar. */}
      <View style={{ borderTopWidth: 1, borderTopColor: colors.borda.subtil, paddingTop: spacing.s, paddingBottom: spacing.m, gap: spacing.s }}>
        {assistenteDesligado ? (
          <Aviso tom="aviso" titulo="Assistente desligado">Com estas mudanças, as personagens criam-se no formulário: o assistente segue as regras do livro.</Aviso>
        ) : null}
        {nAvisos ? (
          <Aviso tom="perigo" titulo={nAvisos === 1 ? '1 problema por resolver' : `${nAvisos} problemas por resolver`}>{problemas.join(' ')}</Aviso>
        ) : null}
        {erroGuardar ? <Text variant="corpo/s" tone="perigo">{erroDe(erroGuardar, 'Não foi possível guardar.')} As tuas mudanças continuam aqui.</Text> : null}
        <View style={{ flexDirection: largo ? 'row' : 'column', alignItems: largo ? 'center' : 'stretch', gap: spacing.xs }}>
          <Text variant="corpo/xs" tone="secundario" style={largo ? { flex: 1 } : undefined}>
            {aGuardar ? 'A guardar…' : sujo ? 'Mudanças por guardar' : vazia(r) ? 'Igual ao livro' : 'Tudo guardado'}
          </Text>
          {criacao ? (
            <View style={largo ? { width: 200 } : undefined}><Button label="Fazer depois" variant="contorno" size="m" onPress={irParaCampanha} /></View>
          ) : null}
          <View style={largo ? { width: 240 } : undefined}>
            <Button label="Guardar" size="m" disabled={!sujo || nAvisos > 0} loading={aGuardar} onPress={() => gravar(criacao ? irParaCampanha : undefined)} />
          </View>
        </View>
      </View>

      {edicao ? (() => {
        const { def, e } = edicao;
        const a = ajusteDe(r, def.id);
        const linhas = linhasDoEditor(def.base, a, def.chave);
        const fechar = () => setEdicao(null);
        const aplicarAjuste = (novo: Ajuste<Item> | undefined) => { mudarSecao(def.id, novo); fechar(); };
        return (
          <EditorItem def={def} edicao={e} vista={vista} existentes={linhas.map((l) => def.chave(l.item))} substituida={a?.modo === 'substituir'}
            onClose={fechar}
            onAplicar={(item, antiga) => aplicarAjuste(guardarItem(a, def.base, item, def.chave, antiga))}
            onEsconder={(k) => aplicarAjuste(esconderItem(a, k, def.base, def.chave))}
            onMostrar={(k) => aplicarAjuste(mostrarItem(a, k))}
            onRepor={(k) => aplicarAjuste(reporItem(a, k, def.chave))} />
        );
      })() : null}

      <Sheet visible={confirmar === 'zero'} posicao="fundo" title="Começar do zero?" onClose={() => setConfirmar(null)}
        texto={`Todas as listas ficam vazias e constróis o conteúdo de raiz. Os testes continuam a lançar-se como em ${base.nome}. Nada muda até guardares.`}>
        <View style={{ gap: spacing.xs }}>
          <Button label="Começar do zero" variant="perigo" size="m" onPress={() => {
            // O nome, as notas e o guia ficam: só as listas recomeçam.
            setR((x) => ({ ...comecarDoZero(), ...(x.titulo ? { titulo: x.titulo } : {}), ...(x.notas ? { notas: x.notas } : {}), ...(x.guia ? { guia: x.guia } : {}) }));
            setVersao((v) => v + 1);
            setConfirmar(null);
          }} />
          <Button label="Cancelar" variant="contorno" size="m" onPress={() => setConfirmar(null)} />
        </View>
      </Sheet>

      <Sheet visible={confirmar === 'repor'} posicao="fundo" title="Repor tudo ao original?" onClose={() => setConfirmar(null)}
        texto="A mesa volta ao livro tal como está. As mudanças guardadas apagam-se e não dá para desfazer.">
        <View style={{ gap: spacing.xs }}>
          <Button label="Repor tudo" variant="perigo" size="m" loading={repor.isPending} onPress={() => repor.mutate(undefined, {
            onSuccess: () => { setR({ v: 1 }); setGuardada({ v: 1 }); setVersao((v) => v + 1); setConfirmar(null); setSecao(null); },
          })} />
          {repor.error ? <Text variant="corpo/s" tone="perigo" align="center">{erroDe(repor.error, 'Não foi possível repor.')}</Text> : null}
          <Button label="Cancelar" variant="contorno" size="m" onPress={() => setConfirmar(null)} />
        </View>
      </Sheet>

      <Sheet visible={confirmar === 'herdar'} posicao="fundo" title="Voltar a herdar?" onClose={() => setConfirmar(null)}
        texto="A lista volta à do livro e as mudanças desta secção perdem-se.">
        <View style={{ gap: spacing.xs }}>
          <Button label="Voltar a herdar" variant="perigo" size="m" onPress={() => { if (defAtiva) mudarSecao(defAtiva.id, undefined); setVersao((v) => v + 1); setConfirmar(null); }} />
          <Button label="Cancelar" variant="contorno" size="m" onPress={() => setConfirmar(null)} />
        </View>
      </Sheet>

      <Sheet visible={!!saida} posicao="fundo" title="Sair sem guardar?" onClose={() => setSaida(null)}
        texto="Tens mudanças por guardar. Se saíres agora, perdem-se.">
        <View style={{ gap: spacing.xs }}>
          <Button label="Guardar e sair" size="m" disabled={nAvisos > 0} loading={aGuardar} onPress={() => {
            const s = saida;
            gravar(() => { setSaida(null); s?.repetir(); });
          }} />
          <Button label="Sair sem guardar" variant="perigo" size="m" onPress={() => { const s = saida; setSaida(null); if (s) sairJa(s.repetir); }} />
          <Button label="Continuar a editar" variant="contorno" size="m" onPress={() => setSaida(null)} />
        </View>
      </Sheet>
    </Screen>
  );
}

/** Uma secção aberta: modo (herdada ou lista própria), procura, itens com o estado e "Acrescentar". */
function EditorSecao({ def, r, vista, colunas, onMudar, onEditar, onHerdar }: {
  def: DefSecao; r: Personalizacao; vista: Sistema; colunas: number;
  onMudar: (a: Ajuste<Item> | undefined) => void; onEditar: (e: Edicao) => void; onHerdar: () => void;
}) {
  const [procura, setProcura] = useState('');
  const a = ajusteDe(r, def.id);
  const substituida = a?.modo === 'substituir';
  const linhas = linhasDoEditor(def.base, a, def.chave);
  const visiveis = procura.trim() ? linhas.filter((l) => chaveNormal(String(l.item.nome ?? l.item.titulo ?? '')).includes(chaveNormal(procura))) : linhas;
  const ativos = linhas.filter((l) => l.estado !== 'escondido').length;
  const daMesa = linhas.filter((l) => l.estado === 'novo').length;
  const cheia = ativos >= def.maximo;

  return (
    <Secao titulo={def.titulo} contagem={substituida ? `${ativos} · lista da mesa` : daMesa ? `${ativos} · ${daMesa} da mesa` : `${ativos}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s, marginBottom: spacing.xs }}>
        <Text variant="corpo/s" tone="secundario" style={{ flex: 1 }}>
          {substituida ? 'Lista própria da mesa: o livro já não conta aqui.' : `${def.feminino ? 'Herdadas' : 'Herdados'} do livro, com as mudanças da mesa por cima.`}
        </Text>
        <Pressable accessibilityRole="button" onPress={substituida ? onHerdar : () => onMudar(substituirSecao(def.base, a, def.chave))} hitSlop={8}
          style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text variant="corpo/s" tone="marca" style={{ fontFamily: fonts.textoSemiBold }}>{substituida ? 'Voltar a herdar' : 'Substituir a lista toda'}</Text>
        </Pressable>
      </View>

      {linhas.length > 12 ? (
        <View style={{ flexDirection: 'row', marginBottom: spacing.xs }}>
          <SearchBar placeholder={`Procurar ${def.singular}`} value={procura} onChangeText={setProcura} accessibilityLabel={`Procurar ${def.singular}`} />
        </View>
      ) : null}

      {!linhas.length ? <Text tone="secundario">Sem {def.titulo.toLowerCase()}. Acrescenta {def.feminino ? 'a primeira' : 'o primeiro'}.</Text> : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.xl }}>
        {visiveis.map((l) => (
          <View key={def.chave(l.item)} style={{ width: colunas === 2 ? '47%' : '100%', flexGrow: 1 }}>
            <LinhaItem def={def} l={l} vista={vista} onPress={() => onEditar({ item: l.item, estado: l.estado, original: l.original })} />
          </View>
        ))}
      </View>

      <View style={{ marginTop: spacing.s }}>
        {cheia ? <Text variant="corpo/s" tone="secundario">Chegaste ao máximo de {def.maximo}.</Text>
          : <Acrescentar label={`Acrescentar ${def.singular}`} onPress={() => onEditar({ item: null, estado: 'novo' })} />}
      </View>
    </Secao>
  );
}

function LinhaItem({ def, l, vista, onPress }: { def: DefSecao; l: LinhaEditor<Item>; vista: Sistema; onPress: () => void }) {
  const f = def.feminino;
  const meta = l.estado === 'novo' ? 'Da mesa' : l.estado === 'alterado' ? (f ? 'Alterada' : 'Alterado') : l.estado === 'escondido' ? (f ? 'Escondida' : 'Escondido') : undefined;
  const titulo = String(l.item.nome ?? l.item.titulo ?? def.chave(l.item));
  const estadoTexto = l.estado === 'novo' ? 'da mesa' : l.estado === 'alterado' ? `${f ? 'alterada' : 'alterado'} pela mesa` : l.estado === 'escondido' ? `${f ? 'escondida' : 'escondido'} da mesa` : 'do livro';
  return (
    <ListRow title={titulo} subtitle={subtituloItem(def, l, vista)} meta={meta} metaTone={l.estado === 'escondido' ? 'secundario' : 'marca'}
      revisto={l.estado === 'novo' || l.estado === 'alterado'} esbatido={l.estado === 'escondido'} chevron onPress={onPress}
      accessibilityLabel={`${titulo}, ${estadoTexto}`} />
  );
}

const nomeAtributo = (vista: Sistema, id: unknown) => vista.atributos.find((a) => a.id === id)?.nome ?? String(id ?? '');

function subtituloItem(def: DefSecao, l: LinhaEditor<Item>, vista: Sistema): string | undefined {
  const i = l.item;
  if (def.id === 'pericias') {
    const mudouAtributo = l.original && l.original.atributo !== i.atributo;
    return `${nomeAtributo(vista, i.atributo)}${mudouAtributo ? ` · no livro, ${nomeAtributo(vista, l.original!.atributo)}` : ''}`;
  }
  if (def.id === 'atributos') return String(i.id ?? '');
  if (def.id === 'recursos') return String(i.chave ?? '');
  if (def.id === 'referencias') { const n = Array.isArray(i.linhas) ? i.linhas.length : 0; return `${n} ${n === 1 ? 'linha' : 'linhas'}`; }
  const pericias = Array.isArray(i.pericias) ? (i.pericias as string[]).join(', ') : '';
  return pericias || String(i.descricao ?? '') || undefined;
}

function subtituloSecao(s: DefSecao, r: Personalizacao): string {
  if (s.id === 'guia') return 'Resumo, como se joga, mestre, jogadores e sessão zero';
  const linhas = linhasDoEditor(s.base, ajusteDe(r, s.id), s.chave);
  if (ajusteDe(r, s.id)?.modo === 'substituir') return `${linhas.length} na lista da mesa`;
  const livro = linhas.filter((l) => l.estado !== 'novo' && l.estado !== 'escondido').length;
  const mesa = linhas.length - linhas.filter((l) => l.estado !== 'novo').length;
  return mesa ? `${livro} do livro · ${mesa} da mesa` : `${livro} do livro`;
}

function metaDe(s: DefSecao, d: ReturnType<typeof diferencas>): string | undefined {
  if (s.id === 'guia') return d.guia ? 'Ajustado' : undefined;
  const k = contagemDe(d, s.id);
  if (!k) return undefined;
  if (k.substituida) return 'Lista própria';
  const n = k.novos + k.alterados + k.escondidos;
  return n ? `${n} ${n === 1 ? 'mudança' : 'mudanças'}` : undefined;
}

/** Aviso sem caixa: filete de 2 à esquerda, título e texto. */
function Aviso({ tom, titulo, children }: { tom: 'aviso' | 'perigo'; titulo: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View accessibilityLiveRegion="polite" style={{ borderLeftWidth: 2, borderLeftColor: colors.texto[tom], paddingLeft: spacing.s, gap: 2 }}>
      <Text variant="corpo/s" tone={tom === 'perigo' ? 'perigo' : 'principal'} style={{ fontFamily: fonts.textoSemiBold }}>{titulo}</Text>
      <Text variant="corpo/s">{children}</Text>
    </View>
  );
}
