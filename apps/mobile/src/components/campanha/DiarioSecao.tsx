import { View } from 'react-native';
import { router } from 'expo-router';
import { fonts, spacing } from '@alethea/tokens';
import { Button, Text } from '@/components/ui';
import { ultimoResumo } from '@/lib/diario';
import type { Session } from '@/lib/types';
import { Secao } from './Secao';

/** O último resumo da mesa, para entrar na sessão a saber onde a história ficou. */
export function DiarioSecao({ campaignId, sessoes, mestre }: { campaignId: string; sessoes: Session[]; mestre: boolean }) {
  const ultimo = ultimoResumo(sessoes);
  return (
    <Secao titulo="Diário da campanha" contagem={ultimo ? `Sessão ${ultimo.numero}` : undefined}>
      {ultimo ? (
        <View style={{ gap: spacing.xxs }}>
          <Text variant="corpo/m" style={{ fontFamily: fonts.textoSemiBold }}>{ultimo.sessao.title}</Text>
          <Text variant="corpo/s" tone="secundario" numberOfLines={4}>{ultimo.resumo}</Text>
        </View>
      ) : (
        <Text variant="corpo/s" tone="secundario">
          {mestre ? 'Escreve o que aconteceu em cada sessão e quem o grupo conheceu.' : 'O mestre ainda não escreveu o resumo de nenhuma sessão.'}
        </Text>
      )}
      <Button label="Abrir o diário" variant="contorno" size="m" onPress={() => router.push({ pathname: '/campanhas/diario', params: { id: campaignId } })} />
    </Secao>
  );
}
