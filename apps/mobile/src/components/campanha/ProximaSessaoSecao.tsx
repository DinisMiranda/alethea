import { useState } from 'react';
import { View } from 'react-native';
import { spacing } from '@alethea/tokens';
import { Button, Segmented, Sheet, Text, TextField } from '@/components/ui';
import { erroDe } from '@/lib/api';
import { dataHoraDe, minhaPresenca, proximaSessao, quando } from '@/lib/campanha';
import { usePermissao } from '@/lib/permissao';
import { useAgendarSessao, useMarcarPresenca, useProfile } from '@/lib/queries';
import type { Member, Presenca, Session } from '@/lib/types';
import { Secao } from './Secao';

/** Quem vai a uma sessão quer o lembrete: é a altura de pedir a permissão, uma vez e só com o lembrete ligado. */
function useLembretePermitido() {
  const { estado, pedir } = usePermissao();
  const ligado = useProfile().data?.preferences?.notificacoes?.lembreteAtivo ?? true;
  return () => { if (ligado && estado === 'por-pedir') void pedir(); };
}

/** Próxima sessão: data, quem vai, a minha presença e (mestre) agendar. */
export function ProximaSessaoSecao({ campaignId, sessoes, membros, eu, mestre, onLayout }: {
  campaignId: string; sessoes: Session[]; membros: Member[]; eu?: string; mestre: boolean; onLayout?: (y: number) => void;
}) {
  const [agendar, setAgendar] = useState(false);
  const marcar = useMarcarPresenca(campaignId);
  const pedirAvisos = useLembretePermitido();
  const s = proximaSessao(sessoes);
  const numero = s ? sessoes.filter((x) => x.scheduledAt <= s.scheduledAt).length : sessoes.length + 1;

  const nomeDe = (userId: string) => (userId === eu ? 'tu' : membros.find((m) => m.userId === userId)?.username ?? 'jogador');
  const vao = s?.attendance?.filter((a) => a.status === 'presente').map((a) => nomeDe(a.userId)) ?? [];
  const minha = s ? minhaPresenca(s, eu) : null;
  const q = s ? quando(s.scheduledAt) : null;

  return (
    <Secao titulo="Próxima sessão" contagem={`Sessão ${numero}`} onLayout={onLayout}>
      {s && q ? (
        <View style={{ gap: spacing.xs }}>
          <Text variant="titulo/m">{q.dia}</Text>
          <Text variant="corpo/s" tone="secundario">
            {[q.hora, q.falta, vao.length ? `confirmados: ${vao.join(', ')}` : 'ainda ninguém confirmou'].join(' · ')}
          </Text>
          <Segmented<Presenca | ''> variant="contido" label="A tua presença" value={minha ?? ''}
            options={[{ value: 'presente', label: 'Vou' }, { value: 'ausente', label: 'Não vou' }]}
            onChange={(status) => { if (status) marcar.mutate({ sessionId: s.id, status }, { onSuccess: () => { if (status === 'presente') pedirAvisos(); } }); }} />
          {marcar.isError ? <Text variant="corpo/s" tone="perigo">{erroDe(marcar.error)}</Text> : null}
        </View>
      ) : (
        <Text variant="corpo/s" tone="secundario">Ainda não há sessão marcada.</Text>
      )}
      {mestre ? <Button label={s ? 'Agendar sessão' : 'Agendar a primeira'} variant="contorno" size="m" onPress={() => setAgendar(true)} /> : null}
      {agendar ? <AgendarSheet campaignId={campaignId} numero={sessoes.length + 1} onClose={() => setAgendar(false)} /> : null}
    </Secao>
  );
}

function AgendarSheet({ campaignId, numero, onClose }: { campaignId: string; numero: number; onClose: () => void }) {
  const [titulo, setTitulo] = useState(`Sessão ${numero}`);
  const [dia, setDia] = useState('');
  const [hora, setHora] = useState('21:00');
  const [tentou, setTentou] = useState(false);
  const agendar = useAgendarSessao(campaignId);
  const pedirAvisos = useLembretePermitido();
  const iso = dataHoraDe(dia, hora);
  const erroData = tentou && !iso ? 'Escreve um dia futuro (ex.: 19/12) e a hora (ex.: 21:00).' : undefined;

  return (
    <Sheet visible title="Agendar sessão" onClose={onClose}>
      <View style={{ gap: spacing.s }}>
        <TextField label="Título" value={titulo} onChangeText={setTitulo} maxLength={80} />
        <View style={{ flexDirection: 'row', gap: spacing.s }}>
          <View style={{ flex: 1 }}>
            <TextField label="Dia (DD/MM)" placeholder="19/12" value={dia} onChangeText={setDia} keyboardType="numbers-and-punctuation" error={erroData} />
          </View>
          <View style={{ flex: 1 }}>
            <TextField label="Hora" placeholder="21:00" value={hora} onChangeText={setHora} keyboardType="numbers-and-punctuation" />
          </View>
        </View>
        {agendar.isError ? <Text variant="corpo/s" tone="perigo">{erroDe(agendar.error)}</Text> : null}
        <Button label="Agendar" size="m" loading={agendar.isPending} disabled={titulo.trim().length < 2}
          onPress={() => {
            setTentou(true);
            if (iso) agendar.mutate({ title: titulo.trim(), scheduledAt: iso }, { onSuccess: () => { onClose(); pedirAvisos(); } });
          }} />
      </View>
    </Sheet>
  );
}
