import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { fonts, spacing } from '@alethea/tokens';
import { Button, Header, Screen, Text } from '@/components/ui';
import { api } from '@/lib/api';
import { keys, useApiMutation, useNotifications } from '@/lib/queries';
import type { Notification } from '@/lib/types';
import { useTheme } from '@/theme';

const quando = (iso: string) => {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  if (min < 60 * 24) return `há ${Math.round(min / 60)} h`;
  const d = new Date(iso);
  return `${d.getDate()}/${d.getMonth() + 1}`;
};

/** P4 · Notificações: avisos gerados pelos eventos do backend (convites, sessões, lançamentos). */
export default function Avisos() {
  const { colors } = useTheme();
  const { data, isLoading, isError, refetch } = useNotifications();
  const ler = useApiMutation((id: string) => api(`/notifications/${id}/read`, { method: 'PATCH' }), [keys.notifications]);
  const lerTodas = useApiMutation(() => api('/notifications/read-all', { method: 'POST' }), [keys.notifications]);

  const abrir = (n: Notification) => {
    if (!n.readAt) ler.mutate(n.id);
    if (n.type === 'convite.criado') { if (n.data?.joinCode) router.navigate({ pathname: '/campanhas', params: { codigo: n.data.joinCode } }); }
    else if (n.data?.campaignId) router.push(`/campanhas/${n.data.campaignId}`);
  };

  return (
    <Screen>
      <Header title="Avisos" back />
      {isLoading ? <ActivityIndicator color={colors.icone.marca} /> : null}
      {isError && !data ? (
        <View style={{ gap: spacing.s }}>
          <Text tone="secundario">Não foi possível carregar os avisos.</Text>
          <Button label="Tentar outra vez" variant="contorno" size="m" onPress={() => refetch()} />
        </View>
      ) : null}
      <FlatList
        data={data ?? []}
        keyExtractor={(n) => n.id}
        ListEmptyComponent={data ? <Text variant="corpo/s" tone="secundario">Sem avisos por agora.</Text> : undefined}
        renderItem={({ item }) => (
          <Pressable accessibilityRole="button" accessibilityLabel={`${item.readAt ? '' : 'Nova. '}${item.title}. ${item.body ?? ''}`} onPress={() => abrir(item)}
            style={({ pressed }) => ({ flexDirection: 'row', gap: spacing.s, paddingVertical: spacing.s, borderBottomWidth: 1, borderBottomColor: colors.borda.subtil, opacity: pressed ? 0.7 : 1 })}>
            <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 8, backgroundColor: item.readAt ? 'transparent' : colors.superficie.marca }} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="corpo/m" style={{ fontFamily: item.readAt ? fonts.texto : fonts.textoSemiBold }}>{item.title}</Text>
              {item.body ? <Text variant="corpo/s" tone="secundario">{item.body}</Text> : null}
              <Text variant="legenda" tone="secundario">{quando(item.createdAt)}</Text>
            </View>
          </Pressable>
        )}
      />
      {data?.some((n) => !n.readAt) ? (
        <View style={{ paddingVertical: spacing.m }}>
          <Button label="Marcar todas como lidas" variant="contorno" size="m" loading={lerTodas.isPending} onPress={() => lerTodas.mutate(undefined)} />
        </View>
      ) : null}
    </Screen>
  );
}
