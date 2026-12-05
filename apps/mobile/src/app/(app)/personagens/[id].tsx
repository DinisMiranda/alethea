import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { fonts, spacing } from '@alethea/tokens';
import { ArcCard } from '@/components/ArcCard';
import { BarraRecurso, Cartao, fmtBonus, NOME_RECURSO, type RecursoKey } from '@/components/Ficha';
import { Hexagono } from '@/components/Hexagono';
import { ResultadoDado } from '@/components/ResultadoDado';
import { Button, Chip, ChipRow, Header, ListRow, Screen, Sheet, Text, TextField } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { keys, useApiMutation, useCharacter } from '@/lib/queries';
import { itemId, type Character, type Roll } from '@/lib/types';
import { useTheme } from '@/theme';

type RollBody = { expression?: string; label?: string; characterId?: string; attribute?: string; skill?: string; campaignId?: string };

/** CharSheet · Ficha: recursos, perícias, atributos, rituais e armas. Tocar num valor lança os dados certos. */
export default function Ficha() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: c, isLoading, isError } = useCharacter(id);
  const [resultado, setResultado] = useState<{ roll: Roll; body: RollBody } | null>(null);
  const [recurso, setRecurso] = useState<RecursoKey | null>(null);
  const [valor, setValor] = useState(0);
  const [novaPericia, setNovaPericia] = useState(false);
  const [pericia, setPericia] = useState({ nome: '', atributo: 'AGI', bonus: '0', treinada: false });

  const rolar = useApiMutation((body: RollBody) => api<Roll>('/dice/rolls', { method: 'POST', json: body }), [keys.rolls]);
  const atualizar = useApiMutation((v: { k: RecursoKey; atual: number }) => api<Character>(`/characters/${id}/resources/${v.k}`, { method: 'PUT', json: { atual: v.atual } }), [keys.character(id)]);
  const addPericia = useApiMutation((b: object) => api(`/characters/${id}/skills`, { method: 'POST', json: b }), [keys.character(id)]);
  const apagar = useApiMutation(() => api(`/characters/${id}`, { method: 'DELETE' }), [keys.characters]);

  if (isLoading || !c) {
    return (
      <Screen>
        <Header title="Ficha" back />
        {isError ? <Text tone="secundario">Não foi possível abrir esta ficha.</Text> : <ActivityIndicator color={colors.icone.marca} />}
      </Screen>
    );
  }

  const lancar = (body: RollBody) => rolar.mutate({ campaignId: c.campaignId, ...body }, { onSuccess: (roll) => setResultado({ roll, body }) });
  const abrirRecurso = (k: RecursoKey) => { setRecurso(k); setValor(c.resources?.[k]?.atual ?? 0); };
  const atributos = Object.entries(c.attributes ?? {});
  const maxRecurso = recurso ? c.resources?.[recurso]?.maximo ?? 0 : 0;

  return (
    <Screen divisor={false}>
      <Header title="" back />
      <ScrollView contentContainerStyle={{ gap: spacing.m, paddingBottom: spacing.xl }}>
        <View style={{ flexDirection: 'row', gap: spacing.s, alignItems: 'flex-end' }}>
          <ArcCard star showName={false} title={c.name} imageUrl={c.avatarUrl} width={92} />
          <View style={{ flex: 1, gap: spacing.xs, paddingBottom: spacing.xxs }}>
            <Text variant="titulo/m" accessibilityRole="header" style={{ fontFamily: fonts.goticaSemiBold }} numberOfLines={1}>{c.name}</Text>
            <Text variant="corpo/xs" tone="secundario" numberOfLines={1}>{[c.origin, c.class, c.level ? `Nível ${c.level}` : null, c.system].filter(Boolean).join(' · ')}</Text>
            <BarraRecurso k="pv" r={c.resources?.pv} onPress={() => abrirRecurso('pv')} />
            <BarraRecurso k="pe" r={c.resources?.pe} onPress={() => abrirRecurso('pe')} />
            <BarraRecurso k="san" r={c.resources?.san} onPress={() => abrirRecurso('san')} />
          </View>
        </View>

        <Cartao titulo="Atributos">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.s }}>
            {atributos.map(([nome, v]) => (
              <Pressable key={nome} accessibilityRole="button" accessibilityLabel={`Lançar ${nome}, valor ${v}`} onPress={() => lancar({ characterId: c.id, attribute: nome, label: nome })}
                style={({ pressed }) => ({ alignItems: 'center', gap: 2, opacity: pressed ? 0.7 : 1 })}>
                <Hexagono value={v} size={58} />
                <Text variant="corpo/s" style={{ fontFamily: fonts.textoBold }}>{nome}</Text>
              </Pressable>
            ))}
          </View>
        </Cartao>

        <Cartao titulo="Perícias">
          <View style={{ flexDirection: 'row', paddingBottom: spacing.xxs, borderBottomWidth: 1, borderBottomColor: colors.borda.subtil }}>
            {['Perícia', 'Dado', 'Bónus', 'Treino'].map((h, i) => (
              <Text key={h} variant="corpo/s" style={{ fontFamily: fonts.textoBold, flex: i === 0 ? 2.2 : 1, textAlign: i === 0 ? 'left' : 'center' }}>{h}</Text>
            ))}
          </View>
          {c.skills.length === 0 ? <Text variant="corpo/s" tone="secundario">Sem perícias. Acrescenta a primeira.</Text> : null}
          {c.skills.map((s) => {
            const attr = s.atributo ? c.attributes?.[s.atributo] : undefined;
            return (
              <Pressable key={itemId(s)} accessibilityRole="button" accessibilityLabel={`Lançar ${s.nome}`}
                onPress={() => s.atributo && lancar({ characterId: c.id, attribute: s.atributo, skill: s.nome, label: s.nome })}
                style={({ pressed }) => ({ flexDirection: 'row', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.borda.subtil, opacity: pressed ? 0.6 : 1 })}>
                <Text variant="corpo/s" style={{ flex: 2.2 }} numberOfLines={1}>{s.nome}</Text>
                <Text variant="corpo/s" style={{ flex: 1, textAlign: 'center' }}><Text variant="corpo/s" style={{ fontFamily: fonts.textoBold }}>{attr ?? '–'}</Text>{s.atributo ? ` (${s.atributo})` : ''}</Text>
                <Text variant="corpo/s" style={{ flex: 1, textAlign: 'center', fontFamily: fonts.textoBold }}>{fmtBonus(s.bonus)}</Text>
                <Text variant="corpo/s" tone={s.treinada ? 'marca' : 'secundario'} style={{ flex: 1, textAlign: 'center' }}>{s.treinada ? 'Treinada' : '–'}</Text>
              </Pressable>
            );
          })}
          <Button label="+ Perícia" variant="contorno" size="m" onPress={() => setNovaPericia(true)} />
        </Cartao>

        {c.rituals.length ? (
          <Cartao titulo="Rituais">
            {c.rituals.map((r) => (
              <View key={itemId(r)} style={{ gap: spacing.xxs, paddingVertical: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.borda.subtil }}>
                <Text variant="corpo/l" style={{ fontFamily: fonts.textoSemiBold }}>{r.nome}</Text>
                <Text variant="corpo/xs" tone="secundario">{[r.circulo ? `${r.circulo}.º círculo` : null, r.custo].filter(Boolean).join(' · ')}</Text>
                {r.descricao ? <Text variant="corpo/s" tone="secundario">{r.descricao}</Text> : null}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xxs }}>
                  {Object.entries(r.formulas ?? {}).map(([versao, expr]) => (
                    <Chip key={versao} label={`${versao} · ${expr}`} onPress={() => lancar({ expression: expr, label: `${r.nome} · ${versao}`, characterId: c.id })} />
                  ))}
                </View>
              </View>
            ))}
          </Cartao>
        ) : null}

        {c.weapons.length ? (
          <Cartao titulo="Armas">
            {c.weapons.map((w) => (
              <ListRow key={itemId(w)} title={w.nome} subtitle={[w.dano, w.critico, w.alcance].filter(Boolean).join(' · ')} meta={w.dano ? 'Dano' : undefined}
                onPress={w.dano ? () => lancar({ expression: w.dano, label: `${w.nome} · dano`, characterId: c.id }) : undefined} />
            ))}
          </Cartao>
        ) : null}

        <Button label="Apagar personagem" variant="perigo" size="m" loading={apagar.isPending}
          onPress={() => apagar.mutate(undefined, { onSuccess: () => router.replace('/personagens') })} />
      </ScrollView>

      <ResultadoDado roll={resultado?.roll ?? null} onClose={() => setResultado(null)} onAgain={() => resultado && lancar(resultado.body)} />

      <Sheet visible={!!recurso} title={recurso ? NOME_RECURSO[recurso] : ''} onClose={() => setRecurso(null)}>
        <Text align="center" tone="marca" style={{ fontFamily: fonts.gotica, fontSize: 56 }}>{valor} / {maxRecurso}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.xs }}>
          {[-5, -1, 1, 5].map((d) => <Chip key={d} label={fmtBonus(d)} onPress={() => setValor((v) => Math.max(0, Math.min(maxRecurso, v + d)))} />)}
        </View>
        <Button label="Guardar" size="m" loading={atualizar.isPending}
          onPress={() => recurso && atualizar.mutate({ k: recurso, atual: valor }, { onSuccess: () => setRecurso(null) })} />
      </Sheet>

      <Sheet visible={novaPericia} title="Nova perícia" onClose={() => setNovaPericia(false)}>
        <TextField label="Nome" placeholder="Ex.: Percepção" value={pericia.nome} onChangeText={(nome) => setPericia((p) => ({ ...p, nome }))}
          error={addPericia.error instanceof ApiError ? addPericia.error.message : undefined} />
        <ChipRow value={pericia.atributo} onChange={(atributo) => setPericia((p) => ({ ...p, atributo }))} options={atributos.map(([a]) => ({ value: a, label: a }))} />
        <TextField label="Bónus" keyboardType="numbers-and-punctuation" value={pericia.bonus} onChangeText={(bonus) => setPericia((p) => ({ ...p, bonus }))} />
        <Chip label={pericia.treinada ? 'Treinada ✓' : 'Não treinada'} active={pericia.treinada} onPress={() => setPericia((p) => ({ ...p, treinada: !p.treinada }))} />
        <Button label="Acrescentar" size="m" disabled={!pericia.nome.trim()} loading={addPericia.isPending}
          onPress={() => addPericia.mutate(
            { nome: pericia.nome.trim(), atributo: pericia.atributo, bonus: Number.parseInt(pericia.bonus, 10) || 0, treinada: pericia.treinada },
            { onSuccess: () => { setNovaPericia(false); setPericia({ nome: '', atributo: pericia.atributo, bonus: '0', treinada: false }); } },
          )} />
      </Sheet>
    </Screen>
  );
}
