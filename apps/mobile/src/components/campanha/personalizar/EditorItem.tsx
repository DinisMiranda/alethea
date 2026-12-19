import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Plus, X } from 'lucide-react-native';
import { fonts, radius, spacing } from '@alethea/tokens';
import { Button, Chip, IconButton, Rotulo, Sheet, Text, TextField } from '@/components/ui';
import { chaveNormal, chaveRecurso, LIMITES, slug, type EstadoItem } from '@/lib/sistemas/personalizacao';
import type { Sistema } from '@/lib/sistemas';
import { useLayout } from '@/lib/useLayout';
import { useTheme } from '@/theme';
import type { DefSecao, Item } from './secoes';

type Linha = { rotulo: string; valor: string };

export type Edicao = { item: Item | null; estado: EstadoItem | 'novo'; original?: Item };

type Props = {
  def: DefSecao;
  edicao: Edicao;
  /** O catálogo como está no rascunho (atributos e perícias para escolher). */
  vista: Sistema;
  /** As chaves que já existem nesta lista (para recusar repetidas). */
  existentes: string[];
  substituida: boolean;
  onAplicar: (item: Item, chaveAntiga?: string) => void;
  onEsconder: (chave: string) => void;
  onMostrar: (chave: string) => void;
  onRepor: (chave: string) => void;
  onClose: () => void;
};

const texto = (v: unknown) => (typeof v === 'string' ? v : '');
const tipo = (id: DefSecao['id']) => (id.startsWith('opcoes:') ? 'opcoes' : id);

/** Editor de um item (perícia, atributo, recurso, opção ou referência), numa Sheet. "Aplicar" muda o rascunho; o Guardar do ecrã grava. */
export function EditorItem({ def, edicao, vista, existentes, substituida, onAplicar, onEsconder, onMostrar, onRepor, onClose }: Props) {
  const { colors } = useTheme();
  const { height } = useLayout();
  const t = tipo(def.id);
  const novo = !edicao.item;
  const doLivro = !novo && def.base.some((b) => chaveNormal(def.chave(b)) === chaveNormal(def.chave(edicao.item!)));
  const escondido = edicao.estado === 'escondido';
  const [d, setD] = useState<Item>(() => edicao.item ?? (t === 'pericias' ? { nome: '', atributo: vista.atributos[0]?.id ?? '', descricao: '' } : t === 'referencias' ? { titulo: '', linhas: [{ rotulo: '', valor: '' }] } : {}));
  const muda = (campo: string, v: unknown) => setD((x) => ({ ...x, [campo]: v }));

  // A chave do item: sigla, nome, chave ou título (nas opções e recursos novos sai do nome).
  const chaveDe = (x: Item) => (t === 'opcoes' ? (texto(x.id) || slug(texto(x.nome))) : t === 'recursos' ? (texto(x.chave) || chaveRecurso(texto(x.nome))) : def.chave(x));
  const final: Item = t === 'opcoes' ? { ...d, id: chaveDe(d) } : t === 'recursos' ? { ...d, chave: chaveDe(d) } : t === 'atributos' ? { ...d, id: texto(d.id).toUpperCase() } : d;
  const chave = chaveDe(final);
  const chaveAntiga = edicao.item ? def.chave(edicao.item) : undefined;
  const repetida = existentes.some((e) => chaveNormal(e) === chaveNormal(chave) && chaveNormal(e) !== chaveNormal(chaveAntiga ?? '\u0000'));

  const nomeCampo = t === 'referencias' ? 'titulo' : 'nome';
  const semChave = (t === 'opcoes' || t === 'recursos') && !chave;
  const erroNome = !texto(final[nomeCampo]).trim() ? 'Escreve um nome.'
    : semChave ? (t === 'recursos' ? 'O nome precisa de pelo menos duas letras.' : 'O nome precisa de letras ou números.')
      : repetida && t !== 'atributos' ? `Já existe ${def.feminino ? 'uma' : 'um'} ${def.singular} com este nome.` : undefined;
  const erroSigla = t !== 'atributos' ? undefined
    : !/^[A-Z]{2,4}$/.test(texto(final.id)) ? 'A sigla tem 2 a 4 letras (FOR, DES…).'
      : repetida ? 'Já existe um atributo com esta sigla.' : undefined;
  const linhas = (Array.isArray(d.linhas) ? d.linhas : []) as Linha[];
  const erroLinhas = t === 'referencias' && !linhas.some((l) => l.rotulo.trim() && l.valor.trim()) ? 'Escreve pelo menos uma linha.' : undefined;
  const erro = erroNome ?? erroSigla ?? erroLinhas;
  const aplicar = () => {
    const limpo = t === 'referencias' ? { ...final, linhas: linhas.filter((l) => l.rotulo.trim() && l.valor.trim()) } : final;
    onAplicar(limpo, chaveAntiga);
  };

  const subtitulo = novo ? undefined
    : escondido ? `${def.feminino ? 'Escondida' : 'Escondido'} da mesa`
      : edicao.estado === 'novo' ? 'Da mesa'
        : edicao.estado === 'alterado' ? `${cap(def.singular)} do livro · ${def.feminino ? 'alterada' : 'alterado'} pela mesa`
          : `${cap(def.singular)} do livro`;
  const so = escondido; // escondido: só leitura até se mostrar

  return (
    <Sheet visible title={novo ? `${def.feminino ? 'Nova' : 'Novo'} ${def.singular}` : texto(edicao.item![nomeCampo]) || def.chave(edicao.item!)} texto={subtitulo} onClose={onClose}>
      <ScrollView style={{ maxHeight: height * 0.6 }} contentContainerStyle={{ gap: spacing.m }} keyboardShouldPersistTaps="handled">
        {t === 'atributos' ? (
          <TextField label="Sigla" value={texto(d.id)} onChangeText={(v) => muda('id', v.toUpperCase())} editable={novo && !so} maxLength={4} autoCapitalize="characters" error={novo ? erroSigla : undefined} />
        ) : null}

        <View style={{ gap: spacing.xxs }}>
          <TextField label={t === 'referencias' ? 'Título' : 'Nome'} value={texto(d[nomeCampo])} onChangeText={(v) => muda(nomeCampo, v)}
            editable={!so && !(doLivro && (t === 'pericias' || t === 'referencias'))} maxLength={LIMITES.nome} error={erroNome && texto(d[nomeCampo]) ? erroNome : undefined} />
          {doLivro && (t === 'pericias' || t === 'referencias') ? (
            <Text variant="legenda" tone="secundario">O nome liga {def.feminino ? 'a' : 'o'} {def.singular} ao livro. Para outro nome, esconde {def.feminino ? 'esta' : 'este'} e acrescenta {def.feminino ? 'uma nova' : 'um novo'}.</Text>
          ) : null}
        </View>

        {t === 'recursos' ? <Text variant="corpo/s" tone="secundario">Chave na ficha: {chave || '—'}</Text> : null}

        {t === 'pericias' ? (
          <View style={{ gap: spacing.xs }}>
            <Rotulo>Atributo</Rotulo>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
              {vista.atributos.map((a) => <Chip key={a.id} label={a.id} active={d.atributo === a.id} onPress={so ? undefined : () => muda('atributo', a.id)} />)}
            </View>
          </View>
        ) : null}

        {t === 'opcoes' ? (
          <View style={{ gap: spacing.xs }}>
            <Rotulo>Perícias que dá</Rotulo>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
              {vista.pericias.map((p) => {
                const atual = (Array.isArray(d.pericias) ? d.pericias : []) as string[];
                const tem = atual.includes(p.nome);
                // O servidor aceita até 20 perícias por opção.
                const pode = !so && (tem || atual.length < 20);
                return <Chip key={p.nome} label={p.nome} active={tem} onPress={pode ? () => muda('pericias', tem ? atual.filter((x) => x !== p.nome) : [...atual, p.nome]) : undefined} />;
              })}
            </View>
          </View>
        ) : null}

        {t === 'referencias' ? (
          <View style={{ gap: spacing.xs }}>
            <Rotulo>Linhas</Rotulo>
            {linhas.map((l, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: spacing.xs, alignItems: 'flex-end' }}>
                <View style={{ flex: 1 }}><TextField label="Rótulo" value={l.rotulo} editable={!so} maxLength={LIMITES.nome} onChangeText={(v) => muda('linhas', linhas.map((x, j) => (j === i ? { ...x, rotulo: v } : x)))} /></View>
                <View style={{ flex: 1 }}><TextField label="Valor" value={l.valor} editable={!so} maxLength={LIMITES.textoGuia} onChangeText={(v) => muda('linhas', linhas.map((x, j) => (j === i ? { ...x, valor: v } : x)))} /></View>
                {!so ? <IconButton Icon={X} label={`Tirar a linha ${i + 1}`} onPress={() => muda('linhas', linhas.filter((_, j) => j !== i))} /> : null}
              </View>
            ))}
            {!so && linhas.length < LIMITES.linhas ? <Acrescentar label="Acrescentar linha" onPress={() => muda('linhas', [...linhas, { rotulo: '', valor: '' }])} /> : null}
            {erroLinhas && linhas.length ? <Text variant="corpo/s" tone="perigo">{erroLinhas}</Text> : null}
          </View>
        ) : null}

        {t !== 'referencias' ? (
          <TextField label="Descrição" value={texto(d.descricao)} onChangeText={(v) => muda('descricao', v)} editable={!so} multiline maxLength={LIMITES.descricao}
            style={{ height: 100, paddingTop: spacing.s, textAlignVertical: 'top' }} />
        ) : null}

        {edicao.estado === 'alterado' && edicao.original ? (
          <View style={{ borderLeftWidth: 2, borderLeftColor: colors.borda.subtil, paddingLeft: spacing.s }}>
            <Text variant="corpo/s" tone="secundario"><Text variant="corpo/s" style={{ fontFamily: fonts.textoSemiBold }}>No livro </Text>{noLivro(t, edicao.original, vista)}</Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={{ gap: spacing.xs }}>
        {escondido ? (
          <>
            <Button label="Mostrar" size="m" onPress={() => onMostrar(chaveAntiga!)} />
            {!substituida ? <Button label="Repor original" variant="contorno" size="m" onPress={() => onRepor(chaveAntiga!)} /> : null}
          </>
        ) : (
          <>
            <Button label="Aplicar" size="m" disabled={!!erro} onPress={aplicar} />
            {novo ? null : substituida ? (
              <Button label="Tirar da lista" variant="perigo" size="m" onPress={() => onEsconder(chaveAntiga!)} />
            ) : edicao.estado === 'novo' ? (
              <Button label="Apagar" variant="perigo" size="m" onPress={() => onEsconder(chaveAntiga!)} />
            ) : (
              <View style={{ flexDirection: 'row', gap: spacing.xs }}>
                {edicao.estado === 'alterado' ? <View style={{ flex: 1 }}><Button label="Repor original" variant="contorno" size="m" onPress={() => onRepor(chaveAntiga!)} /></View> : null}
                <View style={{ flex: 1 }}><Button label="Esconder" variant="contorno" size="m" onPress={() => onEsconder(chaveAntiga!)} /></View>
              </View>
            )}
          </>
        )}
      </View>
    </Sheet>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** O original, numa linha ("Sabedoria · Esconder-te e mover-te sem ser notado."). */
function noLivro(t: string, o: Item, vista: Sistema): string {
  const desc = texto(o.descricao);
  if (t === 'pericias') {
    const at = vista.atributos.find((a) => a.id === o.atributo)?.nome ?? texto(o.atributo);
    return [at, desc].filter(Boolean).join(' · ');
  }
  if (t === 'opcoes') return [texto(o.nome), Array.isArray(o.pericias) ? (o.pericias as string[]).join(', ') : '', desc].filter(Boolean).join(' · ');
  if (t === 'referencias') return (Array.isArray(o.linhas) ? (o.linhas as Linha[]) : []).map((l) => `${l.rotulo}: ${l.valor}`).join(' · ');
  return [texto(o.nome), desc].filter(Boolean).join(' · ');
}

/** Pílula de contorno dourado "+ Acrescentar …" (44 de altura). */
export function Acrescentar({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => ({ minHeight: 44, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: spacing.xxs, paddingHorizontal: spacing.m,
        borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borda.marca, opacity: pressed ? 0.7 : 1 })}>
      <Plus size={16} color={colors.icone.marca} />
      <Text variant="corpo/s" tone="marca" style={{ fontFamily: fonts.textoSemiBold }}>{label}</Text>
    </Pressable>
  );
}
