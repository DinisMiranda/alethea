import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { spacing } from '@alethea/tokens';
import { Button, Sheet, Text, TextField } from '@/components/ui';
import { erroDe } from '@/lib/api';
import { quando } from '@/lib/campanha';
import { sessoesDoDiario } from '@/lib/diario';
import { useGuardarResumo, useSessions } from '@/lib/queries';
import { juntarAoResumo } from '@/lib/resumoCombate';
import { useTheme } from '@/theme';

/** Depois de terminar (RF18): o mestre revê o rascunho e junta-o ao resumo da sessão mais recente. */
export function ResumoCombateSheet({ campaignId, rascunho, onClose }: { campaignId: string; rascunho: string; onClose: () => void }) {
  const { colors } = useTheme();
  const sessoes = useSessions(campaignId);
  const { refetch } = sessoes;
  // O texto grava-se por inteiro: juntar a um resumo em cache apagava o que se escreveu noutro aparelho.
  useEffect(() => { void refetch(); }, [refetch]);
  const lidas = sessoes.isFetchedAfterMount && !sessoes.isError && !sessoes.isFetching ? sessoes.data : undefined;
  const guardar = useGuardarResumo(campaignId);
  const [texto, setTexto] = useState(rascunho);
  const alvo = lidas ? sessoesDoDiario(lidas)[0] : undefined;
  const junto = alvo ? juntarAoResumo(alvo.resumo, texto) : null;
  const erro = guardar.isError ? erroDe(guardar.error) ?? 'Não foi possível guardar no diário.' : alvo && junto === null ? 'O resumo desta sessão já não tem espaço para isto.' : undefined;

  return (
    <Sheet visible title="Combate terminado" onClose={onClose}>
      {!lidas && !sessoes.isError ? <ActivityIndicator color={colors.icone.marca} /> : alvo ? (
        <>
          <TextField label="O que aconteceu" value={texto} onChangeText={setTexto} maxLength={2000} multiline
            style={{ height: 140, paddingTop: spacing.s, textAlignVertical: 'top' }} error={erro} />
          <Text variant="corpo/s" tone="secundario">{`Junta-se ao resumo da sessão ${alvo.numero} (${quando(alvo.sessao.scheduledAt).dia}), que toda a mesa lê.`}</Text>
          <Button label="Guardar no diário" size="m" loading={guardar.isPending} disabled={!texto.trim() || !junto}
            onPress={() => { if (junto) guardar.mutate({ sessionId: alvo.sessao.id, resumo: junto }, { onSuccess: onClose }); }} />
        </>
      ) : (
        <Text variant="corpo/s" tone="secundario">
          {sessoes.isError ? 'Não foi possível abrir o diário.' : 'O diário guarda resumos por sessão, e esta campanha ainda não teve nenhuma. Marca uma na página da campanha.'}
        </Text>
      )}
      <Button label={alvo ? 'Agora não' : 'Fechar'} variant="suave" size="m" onPress={onClose} />
    </Sheet>
  );
}
