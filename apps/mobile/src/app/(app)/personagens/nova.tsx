import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Minus, Plus } from 'lucide-react-native';
import { radius, spacing, touchTarget } from '@alethea/tokens';
import { ArcCard } from '@/components/ArcCard';
import { EscolherArte } from '@/components/EscolherArte';
import { Button, ChipRow, Header, Rotulo, Screen, Text, TextField } from '@/components/ui';
import { SISTEMAS_COM_ASSISTENTE } from '@/lib/assistente/passos';
import { api, erroDe } from '@/lib/api';
import { useApiMutation, useCampaigns, useProfile } from '@/lib/queries';
import { faixaAtributo } from '@/lib/ficha';
import { ordenarSistemas, sistemaDe } from '@/lib/sistemas';
import { useCatalogoDaCampanha } from '@/lib/useCatalogo';
import type { Character } from '@/lib/types';
import { useTheme } from '@/theme';

/** Valor inicial de um recurso no formulário (o jogador acerta-o à mão); alguns começam baixos pelas regras. */
const RECURSO_INICIAL = 10;
const RECURSOS_BAIXOS: Record<string, number> = { fome: 1, potencia: 1, humanidade: 7, dv: 1 };

function Stepper({ label, value, onChange, min = 0, max = 99 }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  const { colors } = useTheme();
  const btn = (Icon: typeof Plus, delta: number, a11y: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${a11y} ${label}`} disabled={value + delta < min || value + delta > max}
      onPress={() => onChange(value + delta)} style={({ pressed }) => ({ width: touchTarget, height: touchTarget, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borda.marca, alignItems: 'center', justifyContent: 'center',
        opacity: value + delta < min || value + delta > max ? 0.35 : pressed ? 0.7 : 1 })}>
      <Icon size={16} color={colors.icone.marca} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.borda.subtil }}>
      <Text variant="corpo/m" style={{ flex: 1 }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s }} accessibilityLabel={`${label}: ${value}`}>
        {btn(Minus, -1, 'Diminuir')}
        <Text variant="titulo/xs" align="center" style={{ minWidth: 32 }}>{value}</Text>
        {btn(Plus, 1, 'Aumentar')}
      </View>
    </View>
  );
}

/** Nova personagem: identidade, atributos e recursos. Perícias, rituais e armas acrescentam-se na ficha. */
export default function NovaPersonagem() {
  const campanhas = useCampaigns();
  // Vindo da página da campanha ("Criar personagem"): a campanha e o sistema já vêm escolhidos.
  const params = useLocalSearchParams<{ campanha?: string; sistema?: string }>();
  const [nome, setNome] = useState('');
  // Os sistemas que a pessoa joga vêm primeiro, e o primeiro já escolhido.
  const sistemas = ordenarSistemas(useProfile().data?.preferences?.sistemas);
  const [escolhido, setSistema] = useState<string | null>(params.sistema ?? null);
  const sistema = escolhido ?? sistemas[0].nome;
  const [campanha, setCampanha] = useState(params.campanha ?? 'nenhuma');
  const [origem, setOrigem] = useState('');
  const [classe, setClasse] = useState('');
  // Só os valores mexidos, por sistema (as siglas repetem-se entre sistemas: FOR em D&D não é FOR em Ordem).
  const [atributos, setAtributos] = useState<Record<string, number>>({});
  const [recursos, setRecursos] = useState<Record<string, number>>({});
  const [retrato, setRetrato] = useState<string | null>(null);
  const [escolher, setEscolher] = useState(false);

  const idSistema = sistemaDe(sistema);
  // Numa campanha com o sistema personalizado, os atributos e recursos são os da mesa.
  const { sistema: catalogo, carregando, erro: erroCatalogo, tentarOutraVez } = useCatalogoDaCampanha(campanha === 'nenhuma' ? undefined : campanha, sistema);
  const faixa = faixaAtributo(idSistema);
  const comAssistente = SISTEMAS_COM_ASSISTENTE.includes(idSistema) && catalogo.assistente && !carregando;
  const chaveDe = (k: string) => `${idSistema}:${k}`;
  const valorAtributo = (id: string) => Math.min(faixa.max, Math.max(faixa.min, atributos[chaveDe(id)] ?? faixa.inicial));
  const valorRecurso = (chave: string) => Math.max(1, recursos[chaveDe(chave)] ?? RECURSOS_BAIXOS[chave] ?? RECURSO_INICIAL);
  const campanhaEscolhida = campanhas.data?.find((x) => x.id === campanha);
  const escolherCampanha = (id: string) => {
    setCampanha(id);
    // A personagem segue o sistema da campanha.
    const c = campanhas.data?.find((x) => x.id === id);
    if (c) setSistema(c.system);
  };
  const criar = useApiMutation((body: object) => api<Character>('/characters', { method: 'POST', json: body }), [['characters']]);
  const guardar = () => criar.mutate(
    {
      name: nome.trim(), system: sistema, avatarUrl: retrato ?? undefined, campaignId: campanha === 'nenhuma' ? undefined : campanha,
      origin: origem.trim() || undefined, class: classe.trim() || undefined,
      attributes: Object.fromEntries(catalogo.atributos.map((a) => [a.id, valorAtributo(a.id)])),
      resources: Object.fromEntries(catalogo.recursos.map((r) => [r.chave, { atual: valorRecurso(r.chave), maximo: valorRecurso(r.chave) }])),
    },
    { onSuccess: (c) => router.replace(`/personagens/${c.id}`) },
  );

  return (
    <Screen>
      <Header title="Nova personagem" back />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.m, paddingBottom: spacing.xl }}>
        <View style={{ gap: spacing.xs }}>
          <Rotulo>Sistema</Rotulo>
          {campanhaEscolhida ? (
            // Numa campanha, a personagem é do sistema dela (e usa as regras da mesa).
            <Text variant="corpo/m">{catalogo.variante ? `${campanhaEscolhida.system} · ${catalogo.variante}` : campanhaEscolhida.system}</Text>
          ) : (
            <ChipRow value={sistema} onChange={setSistema} options={sistemas.map((s) => ({ value: s.nome, label: s.nome }))} />
          )}
        </View>
        {campanhas.data?.length ? (
          <View style={{ gap: spacing.xs }}>
            <Rotulo>Campanha</Rotulo>
            <ChipRow value={campanha} onChange={escolherCampanha} options={[{ value: 'nenhuma', label: 'Nenhuma' }, ...campanhas.data.map((c) => ({ value: c.id, label: c.name }))]} />
          </View>
        ) : null}
        {comAssistente ? (
          <View style={{ gap: spacing.xs }}>
            <Button label="Criar com o assistente" size="m"
              onPress={() => router.push({ pathname: '/personagens/assistente', params: { sistema: idSistema, ...(campanha !== 'nenhuma' ? { campanha } : {}) } })} />
            <Text variant="corpo/s" tone="secundario" align="center">Passo a passo, com as regras do sistema. Ou preenche tu, em baixo.</Text>
          </View>
        ) : null}
        <View style={{ alignItems: 'center', gap: spacing.xs }}>
          <ArcCard star showName={false} title={nome || '?'} imageUrl={retrato} width={92} onPress={() => setEscolher(true)} />
          <Button label={retrato ? 'Mudar retrato' : 'Escolher retrato'} variant="suave" size="m" onPress={() => setEscolher(true)} />
        </View>
        <TextField label="Nome" placeholder="Como se chama?" value={nome} onChangeText={setNome} maxLength={60}
          error={erroDe(criar.error)} />
        <TextField label="Origem" placeholder="Ex.: Investigador" value={origem} onChangeText={setOrigem} maxLength={60} />
        <TextField label="Classe" placeholder="Ex.: Ocultista" value={classe} onChangeText={setClasse} maxLength={60} />
        {catalogo.atributos.length ? (
          <View>
            <Rotulo>Atributos</Rotulo>
            {catalogo.atributos.map((a) => (
              <Stepper key={a.id} label={`${a.nome} (${a.id})`} value={valorAtributo(a.id)} min={faixa.min} max={faixa.max}
                onChange={(v) => setAtributos((x) => ({ ...x, [chaveDe(a.id)]: v }))} />
            ))}
          </View>
        ) : null}
        {catalogo.recursos.length ? (
          <View>
            <Rotulo>Recursos</Rotulo>
            {catalogo.recursos.map((r) => (
              <Stepper key={r.chave} label={r.nome} value={valorRecurso(r.chave)} min={1} max={999} onChange={(v) => setRecursos((x) => ({ ...x, [chaveDe(r.chave)]: v }))} />
            ))}
          </View>
        ) : (
          <Text variant="corpo/s" tone="secundario">Este sistema não tem recursos definidos: acrescenta-os na ficha depois de criar.</Text>
        )}
      </ScrollView>
      <View style={{ paddingTop: spacing.s, paddingBottom: spacing.m }}>
        {erroCatalogo ? (
          <View style={{ gap: spacing.xs, marginBottom: spacing.s }}>
            <Text variant="corpo/s" tone="aviso">Não foi possível carregar as regras desta campanha.</Text>
            <Button label="Tentar outra vez" variant="contorno" size="m" onPress={tentarOutraVez} />
          </View>
        ) : null}
        <Button label="Criar personagem" variant={comAssistente ? 'contorno' : 'primario'} size="m" disabled={!nome.trim() || carregando || erroCatalogo} loading={criar.isPending} onPress={guardar} />
      </View>
      <EscolherArte tipo="retratos" visible={escolher} valor={retrato} onEscolher={setRetrato} onClose={() => setEscolher(false)} />
    </Screen>
  );
}
