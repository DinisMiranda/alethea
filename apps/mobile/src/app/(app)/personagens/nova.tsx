import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Minus, Plus } from 'lucide-react-native';
import { spacing } from '@alethea/tokens';
import { ArcCard } from '@/components/ArcCard';
import { EscolherArte } from '@/components/EscolherArte';
import { Button, ChipRow, Header, ListRow, Rotulo, Screen, Text, TextField } from '@/components/ui';
import { SISTEMAS_COM_ASSISTENTE } from '@/lib/assistente/passos';
import { api, erroDe } from '@/lib/api';
import { useApiMutation, useCampaigns } from '@/lib/queries';
import { SISTEMAS, sistemaDe } from '@/lib/sistemas';
import type { Character } from '@/lib/types';
import { useTheme } from '@/theme';

const ATRIBUTOS = ['AGI', 'FOR', 'INT', 'PRE', 'VIG'] as const;

function Stepper({ label, value, onChange, min = 0, max = 99 }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  const { colors } = useTheme();
  const btn = (Icon: typeof Plus, delta: number, a11y: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${a11y} ${label}`} hitSlop={8} disabled={value + delta < min || value + delta > max}
      onPress={() => onChange(value + delta)} style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: colors.borda.marca, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={16} color={colors.icone.marca} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.borda.subtil }}>
      <Text variant="corpo/m">{label}</Text>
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
  const [sistema, setSistema] = useState<string>(params.sistema ?? 'Ordem Paranormal');
  const [campanha, setCampanha] = useState(params.campanha ?? 'nenhuma');
  const [origem, setOrigem] = useState('');
  const [classe, setClasse] = useState('');
  const [atributos, setAtributos] = useState<Record<string, number>>({ AGI: 1, FOR: 1, INT: 1, PRE: 1, VIG: 1 });
  const [recursos, setRecursos] = useState({ pv: 20, pe: 5, san: 20 });
  const [retrato, setRetrato] = useState<string | null>(null);
  const [escolher, setEscolher] = useState(false);

  const idSistema = sistemaDe(sistema);
  const comAssistente = SISTEMAS_COM_ASSISTENTE.includes(idSistema);
  const criar = useApiMutation((body: object) => api<Character>('/characters', { method: 'POST', json: body }), [['characters']]);
  const guardar = () => criar.mutate(
    {
      name: nome.trim(), system: sistema, avatarUrl: retrato ?? undefined, campaignId: campanha === 'nenhuma' ? undefined : campanha,
      origin: origem.trim() || undefined, class: classe.trim() || undefined, attributes: atributos,
      resources: Object.fromEntries(Object.entries(recursos).map(([k, v]) => [k, { atual: v, maximo: v }])),
    },
    { onSuccess: (c) => router.replace(`/personagens/${c.id}`) },
  );

  return (
    <Screen>
      <Header title="Nova personagem" back />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.m, paddingBottom: spacing.xl }}>
        <View style={{ alignItems: 'center', gap: spacing.xs }}>
          <ArcCard star showName={false} title={nome || '?'} imageUrl={retrato} width={92} onPress={() => setEscolher(true)} />
          <Button label={retrato ? 'Mudar retrato' : 'Escolher retrato'} variant="suave" size="m" onPress={() => setEscolher(true)} />
        </View>
        <TextField label="Nome" placeholder="Como se chama?" value={nome} onChangeText={setNome} maxLength={60}
          error={erroDe(criar.error)} />
        <View style={{ gap: spacing.xs }}>
          <Rotulo>Sistema</Rotulo>
          <ChipRow value={sistema} onChange={setSistema} options={SISTEMAS.map((s) => ({ value: s.nome, label: s.nome }))} />
        </View>
        {campanhas.data?.length ? (
          <View style={{ gap: spacing.xs }}>
            <Rotulo>Campanha</Rotulo>
            <ChipRow value={campanha} onChange={setCampanha} options={[{ value: 'nenhuma', label: 'Nenhuma' }, ...campanhas.data.map((c) => ({ value: c.id, label: c.name }))]} />
          </View>
        ) : null}
        {comAssistente ? (
          <ListRow title="Criar com o assistente" subtitle="Passo a passo, com as regras do sistema" chevron
            onPress={() => router.push({ pathname: '/personagens/assistente', params: { sistema: idSistema, ...(campanha !== 'nenhuma' ? { campanha } : {}) } })} />
        ) : null}
        <TextField label="Origem" placeholder="Ex.: Investigador" value={origem} onChangeText={setOrigem} maxLength={60} />
        <TextField label="Classe" placeholder="Ex.: Ocultista" value={classe} onChangeText={setClasse} maxLength={60} />
        <View>
          <Rotulo>Atributos</Rotulo>
          {ATRIBUTOS.map((a) => <Stepper key={a} label={a} value={atributos[a]} max={5} onChange={(v) => setAtributos((x) => ({ ...x, [a]: v }))} />)}
        </View>
        <View>
          <Rotulo>Recursos</Rotulo>
          <Stepper label="Pontos de vida" value={recursos.pv} min={1} max={999} onChange={(v) => setRecursos((r) => ({ ...r, pv: v }))} />
          <Stepper label="PE" value={recursos.pe} min={1} max={999} onChange={(v) => setRecursos((r) => ({ ...r, pe: v }))} />
          <Stepper label="SAN" value={recursos.san} min={1} max={999} onChange={(v) => setRecursos((r) => ({ ...r, san: v }))} />
        </View>
      </ScrollView>
      <View style={{ paddingBottom: spacing.m }}>
        <Button label="Criar personagem" size="m" disabled={!nome.trim()} loading={criar.isPending} onPress={guardar} />
      </View>
      <EscolherArte tipo="retratos" visible={escolher} valor={retrato} onEscolher={setRetrato} onClose={() => setEscolher(false)} />
    </Screen>
  );
}
