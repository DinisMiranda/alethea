import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Platform } from 'react-native';
import { assinatura, diferenca, PREFIXO, type Lembrete } from './lembretes';

/** Notificações agendadas no próprio aparelho (não passam por nenhum servidor). Na web: notificacoesLocais.web.ts. */
export type Permissao = 'sim' | 'nao' | 'por-pedir' | 'indisponivel';

const CANAL = 'sessoes';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
});

const ler = (p: Notifications.NotificationPermissionsStatus): Permissao =>
  p.granted || p.ios?.status === IosAuthorizationStatus.PROVISIONAL ? 'sim' : p.canAskAgain ? 'por-pedir' : 'nao';

// No Android 13 e seguintes, o pedido de permissão só aparece se já houver um canal.
async function criarCanal() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL, { name: 'Lembretes das sessões', importance: AndroidImportance.HIGH });
  }
}

export const lerPermissao = async (): Promise<Permissao> => ler(await Notifications.getPermissionsAsync());

export async function pedirPermissao(): Promise<Permissao> {
  await criarCanal();
  return ler(await Notifications.requestPermissionsAsync());
}

let ultima: Promise<unknown> = Promise.resolve();

/** Deixa agendados exatamente estes lembretes. As chamadas seguem por ordem, para não se atropelarem. */
export function definirLembretes(lembretes: Lembrete[]): Promise<unknown> {
  ultima = ultima.then(async () => {
    const agendados = await Notifications.getAllScheduledNotificationsAsync();
    const { cancelar, agendar } = diferenca(agendados.map((n) => ({ id: n.identifier, assinatura: n.content.data?.assinatura })), lembretes);
    for (const id of cancelar) await Notifications.cancelScheduledNotificationAsync(id);
    if (agendar.length) await criarCanal();
    for (const l of agendar) {
      await Notifications.scheduleNotificationAsync({
        identifier: l.id,
        content: { title: l.titulo, body: l.corpo, sound: true, data: { url: l.url, assinatura: assinatura(l) } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: l.em, channelId: CANAL },
      });
    }
  }).catch((e) => console.warn('Lembretes por agendar:', e));
  return ultima;
}

/** Chama `abrir` com o endereço do lembrete tocado, também quando foi ele que abriu a app. */
export function aoTocarLembrete(abrir: (url: string) => void): () => void {
  const tratar = (r: Notifications.NotificationResponse | null) => {
    const url = r?.notification.request.content.data?.url;
    if (!r?.notification.request.identifier.startsWith(PREFIXO) || typeof url !== 'string') return;
    Notifications.clearLastNotificationResponse();
    abrir(url);
  };
  tratar(Notifications.getLastNotificationResponse());
  const s = Notifications.addNotificationResponseReceivedListener(tratar);
  return () => s.remove();
}
