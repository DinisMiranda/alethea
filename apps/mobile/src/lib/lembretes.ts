import { minhaPresenca, quando } from './campanha';
import { NOTIFICACOES_PADRAO } from './preferencias';
import type { Campaign, Notificacoes, Session } from './types';

/** Lembretes das sessões (RF14): o que agendar no aparelho. Sem React nem notificações, para os testes. */
export type Lembrete = { id: string; em: number; titulo: string; corpo: string; url: string };

export const PREFIXO = 'sessao-';
const ANTES = { '1h': 60 * 60 * 1000, '1d': 24 * 60 * 60 * 1000 } as const;
/** O iOS guarda no máximo 64 notificações agendadas por app; as mais próximas chegam. */
const MAXIMO = 30;

/** Um lembrete por sessão futura das campanhas ativas, menos as que a pessoa disse que falta. */
export function lembretesDe(
  mesas: { campanha: Pick<Campaign, 'id' | 'name' | 'status'>; sessoes: Session[] }[],
  eu: string, preferencias: Partial<Notificacoes> | undefined, agora = new Date(), timeZone?: string,
): Lembrete[] {
  const p = { ...NOTIFICACOES_PADRAO, ...preferencias };
  if (!p.lembreteAtivo) return [];
  return mesas
    .filter((m) => m.campanha.status === 'ativa')
    .flatMap(({ campanha, sessoes }) => sessoes
      .filter((s) => minhaPresenca(s, eu) !== 'ausente')
      .map((s): Lembrete => {
        const em = Date.parse(s.scheduledAt) - ANTES[p.lembrete];
        const { hora, falta } = quando(s.scheduledAt, new Date(em), timeZone);
        return {
          id: `${PREFIXO}${s.id}`, em, titulo: campanha.name, url: `/campanhas/${campanha.id}`,
          corpo: p.lembrete === '1h' ? `${s.title} começa daqui a 1 hora, às ${hora}.` : `${s.title} é ${falta}, às ${hora}.`,
        };
      }))
    .filter((l) => l.em > agora.getTime())
    .sort((a, b) => a.em - b.em)
    .slice(0, MAXIMO);
}

/** O que muda entre o que está agendado e o que devia estar: cancela-se o que sobra ou mudou, agenda-se o que falta. */
export function diferenca(agendados: { id: string; assinatura: unknown }[], desejados: Lembrete[]) {
  const novos = new Map(desejados.map((l) => [l.id, l]));
  const cancelar: string[] = [];
  for (const a of agendados) {
    if (!a.id.startsWith(PREFIXO)) continue;
    const l = novos.get(a.id);
    if (l && assinatura(l) === a.assinatura) novos.delete(a.id);
    else cancelar.push(a.id);
  }
  return { cancelar, agendar: [...novos.values()] };
}

/** Muda quando muda a hora ou o texto. */
export const assinatura = (l: Lembrete) => `${l.em}|${l.titulo}|${l.corpo}|${l.url}`;
