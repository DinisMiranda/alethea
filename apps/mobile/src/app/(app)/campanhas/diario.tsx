import { useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import { fonts, spacing } from '@alethea/tokens';
import { Cartao } from '@/components/Ficha';
import { Button, Header, Interruptor, ListRow, Rotulo, Screen, Segmented, Sheet, Text, TextField } from '@/components/ui';
import { erroDe } from '@/lib/api';
import { quando } from '@/lib/campanha';
import { registosDe, sessoesDoDiario, type SessaoDoDiario } from '@/lib/diario';
import { useApagarRegisto, useCampaign, useDiario, useGuardarRegisto, useGuardarResumo, useSessions } from '@/lib/queries';
import type { Registo } from '@/lib/types';
import { useTheme } from '@/theme';

type Aba = 'sessoes' | Registo['tipo'];

const TEXTOS = {
  npc: { titulo: 'Quem conheceram', novo: 'Nova personagem', acrescentar: '+ Personagem', exemplo: 'Ex.: Padre Anselmo', vazioMestre: 'Acrescenta quem o grupo encontra pelo caminho.', vazio: 'O grupo ainda não conheceu ninguém.' },
  local: { titulo: 'Por onde passaram', novo: 'Novo lugar', acrescentar: '+ Lugar', exemplo: 'Ex.: Capela de Santo Berço', vazioMestre: 'Acrescenta os lugares da história.', vazio: 'Ainda não há lugares no diário.' },
} as const;

const ALTO = { height: 180, paddingTop: spacing.s, textAlignVertical: 'top' as const };

/** Diário da campanha (RF15): resumo de cada sessão, personagens do mestre e lugares. O mestre escreve, a mesa lê. */
export default function Diario() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const campanha = useCampaign(id ?? '');
  const sessoes = useSessions(id);
  const diario = useDiario(id ?? '');
  const [aba, setAba] = useState<Aba>('sessoes');
  const [resumo, setResumo] = useState<SessaoDoDiario | null>(null);
  const [registo, setRegisto] = useState<Registo | 'novo' | null>(null);

  const mestre = campanha.data?.role === 'mestre';
  const consulta = aba === 'sessoes' ? sessoes : diario;

  return (
    <Screen largura="texto">
      <Header title="Diário" back />
      <ScrollView contentContainerStyle={{ gap: spacing.m, paddingBottom: spacing.xl }}>
        {campanha.data ? <Rotulo accessibilityRole="text">{campanha.data.name}</Rotulo> : null}
        <Segmented<Aba> variant="contido" papel="tabs" label="Partes do diário" value={aba} onChange={setAba}
          options={[{ value: 'sessoes', label: 'Sessões' }, { value: 'npc', label: 'Personagens' }, { value: 'local', label: 'Lugares' }]} />

        {!campanha.data || !consulta.data ? (
          campanha.isError || consulta.isError ? (
            <View style={{ gap: spacing.s }}>
              <Text tone="secundario">Não foi possível abrir o diário.</Text>
              <Button label="Tentar outra vez" variant="contorno" size="m" onPress={() => { void campanha.refetch(); void consulta.refetch(); }} />
            </View>
          ) : <ActivityIndicator color={colors.icone.marca} />
        ) : aba === 'sessoes' ? (
          <Sessoes lista={sessoesDoDiario(sessoes.data ?? [])} mestre={mestre} onEscrever={setResumo} />
        ) : (
          <Registos tipo={aba} lista={registosDe(diario.data, aba)} mestre={mestre} onAbrir={setRegisto} />
        )}
      </ScrollView>

      {resumo ? <ResumoSheet campaignId={id} alvo={resumo} onClose={() => setResumo(null)} /> : null}
      {registo && aba !== 'sessoes' ? (
        <RegistoSheet campaignId={id} tipo={aba} registo={registo === 'novo' ? null : registo} mestre={mestre} onClose={() => setRegisto(null)} />
      ) : null}
    </Screen>
  );
}

function Sessoes({ lista, mestre, onEscrever }: { lista: SessaoDoDiario[]; mestre: boolean; onEscrever: (s: SessaoDoDiario) => void }) {
  if (!lista.length) return <Text variant="corpo/s" tone="secundario">As sessões aparecem aqui depois de acontecerem.</Text>;
  return lista.map((s) => (
    <Cartao key={s.sessao.id}>
      <Rotulo accessibilityRole="text">{`Sessão ${s.numero} · ${quando(s.sessao.scheduledAt).dia}`}</Rotulo>
      <Text variant="corpo/l" accessibilityRole="header" style={{ fontFamily: fonts.textoSemiBold }}>{s.sessao.title}</Text>
      <Text variant="corpo/m" tone={s.resumo ? 'principal' : 'secundario'}>{s.resumo || 'Ainda sem resumo.'}</Text>
      {mestre ? (
        <Button label={s.resumo ? 'Editar o resumo' : 'Escrever o resumo'} accessibilityLabel={`${s.resumo ? 'Editar' : 'Escrever'} o resumo de ${s.sessao.title}`}
          variant="contorno" size="m" onPress={() => onEscrever(s)} />
      ) : null}
    </Cartao>
  ));
}

function Registos({ tipo, lista, mestre, onAbrir }: { tipo: Registo['tipo']; lista: Registo[]; mestre: boolean; onAbrir: (r: Registo | 'novo') => void }) {
  const t = TEXTOS[tipo];
  return (
    <View style={{ gap: spacing.s }}>
      <Rotulo>{t.titulo}</Rotulo>
      {!lista.length ? <Text variant="corpo/s" tone="secundario">{mestre ? t.vazioMestre : t.vazio}</Text> : null}
      <View>
        {lista.map((r) => (
          <ListRow key={r.id} title={r.nome} subtitle={r.descricao || undefined} meta={r.visivel ? undefined : 'Só tu vês'} metaTone="secundario" chevron onPress={() => onAbrir(r)} />
        ))}
      </View>
      {mestre ? <Button label={t.acrescentar} variant="contorno" size="m" onPress={() => onAbrir('novo')} /> : null}
    </View>
  );
}

function ResumoSheet({ campaignId, alvo, onClose }: { campaignId: string; alvo: SessaoDoDiario; onClose: () => void }) {
  const [texto, setTexto] = useState(alvo.resumo);
  const guardar = useGuardarResumo(campaignId);
  return (
    <Sheet visible title={`Sessão ${alvo.numero}`} onClose={onClose}>
      <TextField label="O que aconteceu" placeholder="Onde a história ficou, o que o grupo descobriu, o que falta resolver." value={texto} onChangeText={setTexto}
        maxLength={5000} multiline style={ALTO} error={erroDe(guardar.error)} />
      <Text variant="corpo/s" tone="secundario">Toda a mesa lê este resumo.</Text>
      <Button label="Guardar" size="m" loading={guardar.isPending} disabled={texto.trim() === alvo.resumo}
        onPress={() => guardar.mutate({ sessionId: alvo.sessao.id, resumo: texto.trim() }, { onSuccess: onClose })} />
    </Sheet>
  );
}

/** Ler (jogadores) ou editar (mestre) uma personagem ou um lugar. */
function RegistoSheet({ campaignId, tipo, registo, mestre, onClose }: { campaignId: string; tipo: Registo['tipo']; registo: Registo | null; mestre: boolean; onClose: () => void }) {
  const [nome, setNome] = useState(registo?.nome ?? '');
  const [descricao, setDescricao] = useState(registo?.descricao ?? '');
  const [visivel, setVisivel] = useState(registo?.visivel ?? true);
  const [confirmar, setConfirmar] = useState(false);
  const guardar = useGuardarRegisto(campaignId);
  const apagar = useApagarRegisto(campaignId);

  if (!mestre) {
    return (
      <Sheet visible title={registo?.nome ?? ''} onClose={onClose}>
        <Text variant="corpo/m" tone={registo?.descricao ? 'principal' : 'secundario'}>{registo?.descricao || 'Ainda não se sabe mais nada.'}</Text>
      </Sheet>
    );
  }
  if (confirmar && registo) {
    return (
      <Sheet visible posicao="fundo" Icon={Trash2} title={`Apagar ${registo.nome}?`} texto="Sai do diário de toda a mesa. Não dá para voltar atrás." onClose={() => setConfirmar(false)}>
        {apagar.error ? <Text variant="corpo/s" tone="perigo" align="center">{erroDe(apagar.error)}</Text> : null}
        <Button label="Apagar" variant="perigo" size="m" loading={apagar.isPending} onPress={() => apagar.mutate(registo.id, { onSuccess: onClose })} />
        <Button label="Cancelar" variant="suave" size="m" onPress={() => setConfirmar(false)} />
      </Sheet>
    );
  }
  return (
    <Sheet visible title={registo ? registo.nome : TEXTOS[tipo].novo} onClose={onClose}>
      <TextField label="Nome" placeholder={TEXTOS[tipo].exemplo} value={nome} onChangeText={setNome} maxLength={80} error={erroDe(guardar.error)} />
      <TextField label="Descrição" value={descricao} onChangeText={setDescricao} maxLength={2000} multiline style={{ ...ALTO, height: 120 }} />
      <ListRow title="Os jogadores veem" subtitle={visivel ? 'Toda a mesa lê o nome e a descrição' : 'Só tu vês, até o revelares'} accessibilityRole="switch" accessibilityState={{ checked: visivel }}
        onPress={() => setVisivel((v) => !v)} right={<Interruptor value={visivel} label="Os jogadores veem" decorativo />} />
      <Button label="Guardar" size="m" loading={guardar.isPending} disabled={!nome.trim()}
        onPress={() => guardar.mutate({ id: registo?.id, tipo, nome: nome.trim(), descricao: descricao.trim(), visivel }, { onSuccess: onClose })} />
      {registo ? <Button label="Apagar" variant="suave" size="m" onPress={() => setConfirmar(true)} /> : null}
    </Sheet>
  );
}
