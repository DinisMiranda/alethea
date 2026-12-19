import { useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { fonts, spacing } from '@alethea/tokens';
import { ArcCard } from '@/components/ArcCard';
import { Cartao } from '@/components/Ficha';
import { AtributosFicha } from '@/components/ficha/Atributos';
import { PericiaLinha, SheetTeste, type AlvoTeste, type MaoDoTeste } from '@/components/ficha/Pericias';
import { Recurso, RecursoSheet } from '@/components/ficha/Recursos';
import { Button, Chip, ChipRow, Header, ListRow, Screen, Sheet, Text, TextField } from '@/components/ui';
import { api, erroDe } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { bonito } from '@/lib/dados/expressao';
import { planoDaExpressao } from '@/lib/dados/mao';
import { recursosDaFicha, type RecursoFicha } from '@/lib/ficha';
import { useMesa } from '@/lib/mesa';
import { keys, useApiMutation, useCharacter } from '@/lib/queries';
import { type Sistema } from '@/lib/sistemas';
import { useCatalogoDaCampanha } from '@/lib/useCatalogo';
import { itemId, type Character, type RollBody } from '@/lib/types';
import { useLayout } from '@/lib/useLayout';
import { useTheme } from '@/theme';

/** Como se chama o "bónus" de uma perícia em cada sistema, para a Sheet de nova perícia. */
const NOME_BONUS: Partial<Record<Sistema['id'], string>> = {
  dnd5e: 'Proficiência (+2, ou +4 com especialização)',
  vtm5: 'Pontos (0 a 5)',
  coc7: 'Percentagem',
  ordem: 'Bónus de treino (+5, +10, +15)',
  pf2e: 'Proficiência com o nível (treinado = nível + 2)',
  t20: 'Bónus (treino + metade do nível)',
};

/** CharSheet · Ficha genérica: recursos, atributos e perícias na notação do sistema, rituais e armas. */
export default function Ficha() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: c, isLoading, isError, refetch } = useCharacter(id);

  if (isLoading || !c) {
    return (
      <Screen>
        <Header title="Ficha" back />
        {isError ? (
          <View style={{ gap: spacing.s }}>
            <Text tone="secundario">Não foi possível abrir esta ficha.</Text>
            <Button label="Tentar outra vez" variant="contorno" size="m" onPress={() => refetch()} />
          </View>
        ) : <ActivityIndicator color={colors.icone.marca} />}
      </Screen>
    );
  }
  return <FichaCompleta c={c} />;
}

function FichaCompleta({ c }: { c: Character }) {
  const { colors } = useTheme();
  const { classe } = useLayout();
  const me = useAuth((s) => s.user);
  const minha = !c.ownerId || c.ownerId === me?.id;
  // Numa campanha com o sistema personalizado, a ficha usa o catálogo da mesa (perícias, recursos e atributos dela).
  const { sistema } = useCatalogoDaCampanha(c.campaignId, c.system);

  const [teste, setTeste] = useState<AlvoTeste | null>(null);
  const [recurso, setRecurso] = useState<RecursoFicha | null>(null);
  const [novaPericia, setNovaPericia] = useState(false);

  const testarNaMesa = useMesa((m) => m.testarNaMesa);
  const atualizar = useApiMutation((v: { k: string; atual: number }) => api<Character>(`/characters/${c.id}/resources/${v.k}`, { method: 'PUT', json: { atual: v.atual } }), [keys.character(c.id)]);
  const apagar = useApiMutation(() => api(`/characters/${c.id}`, { method: 'DELETE' }), [keys.characters]);

  /** Todos os lançamentos da ficha caem na mesa dos Dados, com uma faixa a dizer de onde vêm. */
  const lancar = (body: RollBody, mao?: MaoDoTeste) => {
    const expressao = body.expression ?? '';
    testarNaMesa({
      titulo: `Ficha · ${c.name} · ${body.label ?? expressao}`,
      resumo: mao?.resumo ?? bonito(expressao),
      plano: mao?.plano ?? planoDaExpressao(expressao) ?? [],
      body: { campaignId: c.campaignId, ...body },
    });
    setTeste(null);
    router.navigate('/dados');
  };
  const recursos = recursosDaFicha(sistema, c.resources);
  const aoLado = recursos.length <= 3;
  const grelhaRecursos = (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.s, rowGap: spacing.xs }}>
      {recursos.map((r) => (
        <View key={r.chave} style={{ width: aoLado ? '100%' : classe === 'largo' ? '23%' : '47%', flexGrow: aoLado ? 0 : 1 }}>
          <Recurso r={r} onPress={minha ? () => setRecurso(r) : undefined} />
        </View>
      ))}
    </View>
  );
  const linha = [c.origin, c.class, c.level ? `Nível ${c.level}` : null, sistema.nome].filter(Boolean).join(' · ');

  const atributos = (
    <Cartao titulo="Atributos">
      {Object.keys(c.attributes ?? {}).length ? (
        <AtributosFicha sistema={sistema} atributos={c.attributes ?? {}} onLancar={minha ? (a) => setTeste({ atributo: a }) : undefined} />
      ) : <Text variant="corpo/s" tone="secundario">Sem atributos.</Text>}
    </Cartao>
  );
  const pericias = (
    <Cartao titulo="Perícias">
      {c.skills.length === 0 ? <Text variant="corpo/s" tone="secundario">Sem perícias.{minha ? ' Acrescenta a primeira.' : ''}</Text> : null}
      {c.skills.map((s) => (
        <PericiaLinha key={itemId(s)} sistema={sistema} ficha={c} pericia={s}
          onPress={minha && s.atributo ? () => setTeste({ pericia: s, atributo: s.atributo! }) : undefined} />
      ))}
      {minha ? <Button label="+ Perícia" variant="contorno" size="m" onPress={() => setNovaPericia(true)} /> : null}
    </Cartao>
  );
  const extras = (
    <>
      {c.rituals.length ? (
        <Cartao titulo="Rituais">
          {c.rituals.map((r) => (
            <View key={itemId(r)} style={{ gap: spacing.xxs, paddingVertical: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.borda.subtil }}>
              <Text variant="corpo/l" style={{ fontFamily: fonts.textoSemiBold }}>{r.nome}</Text>
              <Text variant="corpo/xs" tone="secundario">{[r.circulo ? `${r.circulo}.º círculo` : null, r.custo].filter(Boolean).join(' · ')}</Text>
              {r.descricao ? <Text variant="corpo/s" tone="secundario">{r.descricao}</Text> : null}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xxs }}>
                {Object.entries(r.formulas ?? {}).map(([versao, expr]) => (
                  <Chip key={versao} label={`${versao} · ${expr}`} onPress={minha ? () => lancar({ expression: expr, label: `${r.nome} · ${versao}`, characterId: c.id }) : undefined} />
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
              onPress={minha && w.dano ? () => lancar({ expression: w.dano, label: `${w.nome} · dano`, characterId: c.id }) : undefined} />
          ))}
        </Cartao>
      ) : null}
    </>
  );

  return (
    <Screen divisor={false}>
      <Header title="" back />
      <ScrollView contentContainerStyle={{ gap: spacing.m, paddingBottom: spacing.xl }}>
        <View style={{ flexDirection: 'row', gap: spacing.s, alignItems: aoLado ? 'flex-end' : 'center' }}>
          <ArcCard star showName={false} title={c.name} imageUrl={c.avatarUrl} width={92} />
          <View style={{ flex: 1, gap: spacing.xs, paddingBottom: spacing.xxs }}>
            <Text variant="titulo/m" accessibilityRole="header" style={{ fontFamily: fonts.goticaSemiBold }} numberOfLines={1}>{c.name}</Text>
            <Text variant="corpo/xs" tone="secundario" numberOfLines={2}>{linha}</Text>
            {!minha ? <Text variant="corpo/xs" tone="marca">Ficha de outro jogador · só leitura</Text> : null}
            {aoLado ? grelhaRecursos : null}
          </View>
        </View>
        {!aoLado ? grelhaRecursos : null}

        {classe === 'largo' ? (
          <View style={{ flexDirection: 'row', gap: spacing.l, alignItems: 'flex-start' }}>
            <View style={{ flex: 2, gap: spacing.m }}>{atributos}</View>
            <View style={{ flex: 3, gap: spacing.m }}>{pericias}</View>
          </View>
        ) : <>{atributos}{pericias}</>}
        {extras}

        {minha ? (
          <Button label="Apagar personagem" variant="perigo" size="m" loading={apagar.isPending}
            onPress={() => apagar.mutate(undefined, { onSuccess: () => router.replace('/personagens') })} />
        ) : null}
      </ScrollView>

      {teste ? (
        <SheetTeste sistema={sistema} ficha={c} alvo={teste} onClose={() => setTeste(null)} onLancar={lancar} />
      ) : null}

      {recurso ? (
        <RecursoSheet r={recurso} aGuardar={atualizar.isPending} erro={erroDe(atualizar.error)} onClose={() => { setRecurso(null); atualizar.reset(); }}
          onGuardar={(atual) => atualizar.mutate({ k: recurso.chave, atual }, { onSuccess: () => setRecurso(null) })} />
      ) : null}

      {novaPericia ? <NovaPericia c={c} sistema={sistema} onClose={() => setNovaPericia(false)} /> : null}
    </Screen>
  );
}

/** Acrescentar uma perícia: sugere as do catálogo e o atributo habitual. */
function NovaPericia({ c, sistema, onClose }: { c: Character; sistema: Sistema; onClose: () => void }) {
  const atributos = Object.keys(c.attributes ?? {}).length ? Object.keys(c.attributes) : sistema.atributos.map((a) => a.id);
  const [nome, setNome] = useState('');
  const [atributo, setAtributo] = useState(atributos[0] ?? '');
  const [bonus, setBonus] = useState('0');
  const [treinada, setTreinada] = useState(false);
  const add = useApiMutation((b: object) => api(`/characters/${c.id}/skills`, { method: 'POST', json: b }), [keys.character(c.id)]);
  const existentes = new Set(c.skills.map((s) => s.nome.toLowerCase()));
  const sugestoes = sistema.pericias.filter((p) => !existentes.has(p.nome.toLowerCase()) && (!nome || p.nome.toLowerCase().startsWith(nome.toLowerCase()))).slice(0, 6);

  return (
    <Sheet visible title="Nova perícia" onClose={onClose}>
      <TextField label="Nome" placeholder="Ex.: Percepção" value={nome} onChangeText={setNome} error={erroDe(add.error)} />
      {sugestoes.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
          {sugestoes.map((p) => <Chip key={p.nome} label={p.nome} onPress={() => { setNome(p.nome); if (atributos.includes(p.atributo)) setAtributo(p.atributo); }} />)}
        </View>
      ) : null}
      <ChipRow value={atributo} onChange={setAtributo} options={atributos.map((a) => ({ value: a, label: a }))} />
      <TextField label={NOME_BONUS[sistema.id] ?? 'Bónus'} keyboardType="numbers-and-punctuation" value={bonus} onChangeText={setBonus} />
      {sistema.id !== 'vtm5' && sistema.id !== 'coc7' ? (
        <Chip label={treinada ? 'Treinada ✓' : 'Não treinada'} active={treinada} onPress={() => setTreinada((t) => !t)} />
      ) : null}
      <Button label="Acrescentar" size="m" disabled={!nome.trim()} loading={add.isPending}
        onPress={() => add.mutate(
          { nome: nome.trim(), atributo, bonus: Number.parseInt(bonus, 10) || 0, treinada: treinada || (sistema.id === 'vtm5' || sistema.id === 'coc7') && (Number.parseInt(bonus, 10) || 0) > 0 },
          { onSuccess: onClose },
        )} />
    </Sheet>
  );
}
