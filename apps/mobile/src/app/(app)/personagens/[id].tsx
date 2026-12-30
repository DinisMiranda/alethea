import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { CircleHelp, Trash2 } from 'lucide-react-native';
import { fonts, spacing } from '@alethea/tokens';
import { ArcCard } from '@/components/ArcCard';
import { Confirmar } from '@/components/Confirmar';
import { Cartao } from '@/components/Ficha';
import { AtributosFicha } from '@/components/ficha/Atributos';
import { ArmaSheet, RitualSheet } from '@/components/ficha/Detalhes';
import { NovoItem } from '@/components/ficha/NovoItem';
import { PericiaLinha, SheetTeste, type AlvoTeste, type MaoDoTeste } from '@/components/ficha/Pericias';
import { Recurso, RecursoSheet } from '@/components/ficha/Recursos';
import { TermosSheet } from '@/components/TermosSheet';
import { Button, Chip, ChipRow, Header, IconButton, ListRow, Screen, Sheet, Text, TextField } from '@/components/ui';
import { api, erroDe } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { bonito } from '@/lib/dados/expressao';
import { planoDaExpressao, planoDoTeste } from '@/lib/dados/mao';
import { descreverTeste, recursosDaFicha, type RecursoFicha } from '@/lib/ficha';
import { useMesa } from '@/lib/mesa';
import { keys, useApiMutation, useCharacter, useGuardarRecurso } from '@/lib/queries';
import { type Sistema } from '@/lib/sistemas';
import { useSeguirCombate } from '@/lib/useCombate';
import { useCatalogoDaCampanha } from '@/lib/useCatalogo';
import { itemId, type Character, type Ritual, type RollBody, type Weapon } from '@/lib/types';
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
  const { classe } = useLayout();
  const me = useAuth((s) => s.user);
  const minha = !c.ownerId || c.ownerId === me?.id;
  // Numa campanha com o sistema personalizado, a ficha usa o catálogo da mesa (perícias, recursos e atributos dela).
  const { sistema } = useCatalogoDaCampanha(c.campaignId, c.system);
  useSeguirCombate(c.campaignId);

  const [teste, setTeste] = useState<AlvoTeste | null>(null);
  const [recurso, setRecurso] = useState<RecursoFicha | null>(null);
  const [novaPericia, setNovaPericia] = useState(false);
  const [ritual, setRitual] = useState<Ritual | null>(null);
  const [arma, setArma] = useState<Weapon | null>(null);
  const [termos, setTermos] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [novo, setNovo] = useState<'weapons' | 'rituals' | null>(null);
  const [tirar, setTirar] = useState<{ tipo: 'weapons' | 'rituals'; id: string; nome: string } | null>(null);

  const testarNaMesa = useMesa((m) => m.testarNaMesa);
  const atualizar = useGuardarRecurso(c.id);
  const apagar = useApiMutation(() => api(`/characters/${c.id}`, { method: 'DELETE' }), [keys.characters]);
  const tirarItem = useApiMutation((t: { tipo: string; id: string }) => api(`/characters/${c.id}/${t.tipo}/${t.id}`, { method: 'DELETE' }), [keys.character(c.id)]);

  // Com a ficha aberta, o menu dos dados oferece as perícias dela, já com a mão certa para o sistema.
  const definirContexto = useMesa((m) => m.definirContexto);
  const limparContexto = useMesa((m) => m.limparContexto);
  useFocusEffect(useCallback(() => {
    if (!minha) return;
    const fome = c.resources?.fome?.atual ?? 0;
    definirContexto({
      characterId: c.id, nome: c.name, campaignId: c.campaignId,
      pericias: c.skills.map(({ nome, atributo, bonus }) => {
        const valor = c.attributes?.[atributo ?? ''] ?? 0;
        return { nome, atributo, plano: planoDoTeste(sistema.resolucao.modo, { valor, bonus, fome }), resumo: descreverTeste(sistema.id, valor, bonus, { fome, pericia: true }) };
      }),
    });
    return () => limparContexto(c.id);
  }, [c, minha, sistema, definirContexto, limparContexto]));

  /** Todos os lançamentos da ficha caem na mesa dos Dados, com uma faixa a dizer de onde vêm. */
  const lancar = (body: RollBody, mao?: MaoDoTeste) => {
    const expressao = body.expression ?? '';
    testarNaMesa({
      titulo: `Ficha · ${c.name} · ${body.label ?? expressao}`,
      resumo: mao?.resumo ?? bonito(expressao),
      plano: mao?.plano ?? planoDaExpressao(expressao) ?? [],
      body: { campaignId: c.campaignId, ...body },
      fichaId: c.id,
    });
    setTeste(null);
    setRitual(null);
    setArma(null);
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
      {c.rituals.length || (minha && sistema.id === 'ordem') ? (
        <Cartao titulo="Rituais">
          {c.rituals.map((r) => (
            <ListRow key={itemId(r)} title={r.nome} subtitle={[r.circulo ? `${r.circulo}.º círculo` : null, r.custo, ...Object.values(r.formulas ?? {})].filter(Boolean).join(' · ')}
              chevron onPress={() => setRitual(r)} />
          ))}
          {minha && sistema.id === 'ordem' ? <Button label="+ Ritual" variant="contorno" size="m" onPress={() => setNovo('rituals')} /> : null}
        </Cartao>
      ) : null}
      {c.weapons.length || minha ? (
        <Cartao titulo="Armas">
          {c.weapons.map((w) => (
            <ListRow key={itemId(w)} title={w.nome} subtitle={[w.dano, w.critico, w.alcance].filter(Boolean).join(' · ')} chevron onPress={() => setArma(w)} />
          ))}
          {minha ? <Button label="+ Arma" variant="contorno" size="m" onPress={() => setNovo('weapons')} /> : null}
        </Cartao>
      ) : null}
    </>
  );

  return (
    <Screen divisor={false}>
      <Header title="" back right={<IconButton Icon={CircleHelp} label="O que quer dizer cada termo" onPress={() => setTermos(true)} />} />
      <ScrollView contentContainerStyle={{ gap: spacing.m, paddingBottom: spacing.xl }}>
        <View style={{ flexDirection: 'row', gap: spacing.s, alignItems: aoLado ? 'flex-end' : 'center' }}>
          <ArcCard star showName={false} title={c.name} imageUrl={c.avatarUrl} width={92} />
          <View style={{ flex: 1, gap: spacing.xs, paddingBottom: spacing.xxs }}>
            <Text variant="titulo/m" accessibilityRole="header" style={{ fontFamily: fonts.goticaSemiBold }} numberOfLines={2}>{c.name}</Text>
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
          <ListRow title="Apagar personagem" titleTone="perigo" onPress={() => setConfirmar(true)} />
        ) : null}
      </ScrollView>

      {teste ? (
        <SheetTeste sistema={sistema} ficha={c} alvo={teste} onClose={() => setTeste(null)} onLancar={lancar} />
      ) : null}

      {recurso ? (
        <RecursoSheet r={recurso} aGuardar={atualizar.isPending} erro={erroDe(atualizar.error)} onClose={() => { setRecurso(null); atualizar.reset(); }}
          onGuardar={(atual) => atualizar.mutate({ chave: recurso.chave, atual }, { onSuccess: () => setRecurso(null) })} />
      ) : null}

      {ritual ? (
        <RitualSheet ritual={ritual} onClose={() => setRitual(null)}
          onTirar={minha ? () => { setTirar({ tipo: 'rituals', id: itemId(ritual), nome: ritual.nome }); setRitual(null); } : undefined}
          onLancar={minha ? (versao, expression) => lancar({ expression, label: `${ritual.nome} · ${versao}`, characterId: c.id }) : undefined} />
      ) : null}
      {arma ? (
        <ArmaSheet arma={arma} onClose={() => setArma(null)}
          onTirar={minha ? () => { setTirar({ tipo: 'weapons', id: itemId(arma), nome: arma.nome }); setArma(null); } : undefined}
          onLancar={minha ? (expression) => lancar({ expression, label: `${arma.nome} · dano`, characterId: c.id }) : undefined} />
      ) : null}
      {confirmar ? (
        <Confirmar Icon={Trash2} titulo={`Apagar ${c.name}?`} texto="A ficha, as perícias e a história perdem-se. Não dá para voltar atrás." acao="Apagar personagem"
          aCorrer={apagar.isPending} erro={erroDe(apagar.error)} onClose={() => { setConfirmar(false); apagar.reset(); }}
          onConfirmar={() => apagar.mutate(undefined, { onSuccess: () => router.replace('/personagens') })} />
      ) : null}
      {tirar ? (
        <Confirmar Icon={Trash2} titulo={`Tirar ${tirar.nome}?`} texto="Sai desta ficha. Podes acrescentar outra vez mais tarde." acao="Tirar da ficha"
          aCorrer={tirarItem.isPending} erro={erroDe(tirarItem.error)} onClose={() => { setTirar(null); tirarItem.reset(); }}
          onConfirmar={() => tirarItem.mutate(tirar, { onSuccess: () => setTirar(null) })} />
      ) : null}
      {novo ? <NovoItem tipo={novo} characterId={c.id} onClose={() => setNovo(null)} /> : null}
      {termos ? <TermosSheet sistema={sistema} onClose={() => setTermos(false)} /> : null}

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
