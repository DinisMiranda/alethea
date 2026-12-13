import type { Sistema } from './sistemas';
import type { Character, Member, Presenca, SessaoZero, Session } from './types';

/** Lógica da página da campanha "pronta a jogar" (S6). Sem React, para os testes. */

export type CampoSessaoZero = 'tom' | 'limites' | 'frequencia';
export type ItemSessaoZero = { id: string; titulo: string; campo?: CampoSessaoZero };

/** Id estável a partir do texto (o backend guarda até 40 caracteres por item). */
const slug = (t: string) =>
  t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-$/, '');

/** Os pontos da sessão zero do sistema e, no fim, o que todas as mesas combinam: tom, limites e frequência. */
export function itensSessaoZero(sistema: Sistema): ItemSessaoZero[] {
  const usados = new Set<string>(['tom', 'limites', 'frequencia']);
  const doSistema = sistema.guia.sessaoZero.map((titulo, i) => {
    let id = slug(titulo) || `item-${i}`;
    if (usados.has(id)) id = `${id.slice(0, 37)}-${i}`;
    usados.add(id);
    return { id, titulo };
  });
  return [
    ...doSistema,
    { id: 'tom', titulo: 'Tom', campo: 'tom' },
    { id: 'limites', titulo: 'Limites', campo: 'limites' },
    { id: 'frequencia', titulo: 'Frequência', campo: 'frequencia' },
  ];
}

export function progressoSessaoZero(itens: ItemSessaoZero[], sz: SessaoZero | undefined) {
  const ids = new Set(itens.map((i) => i.id));
  return { feitos: (sz?.feitos ?? []).filter((f) => ids.has(f)).length, total: itens.length };
}

/** Uma sessão conta como "próxima" até 6 horas depois de começar (pode estar a decorrer). */
const DURACAO = 6 * 60 * 60 * 1000;

export const proximaSessao = (sessoes: Session[], agora = new Date()) =>
  [...sessoes]
    .filter((s) => new Date(s.scheduledAt).getTime() + DURACAO > agora.getTime())
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))[0];

export const minhaPresenca = (s: Session, userId: string | undefined): Presenca | null =>
  s.attendance?.find((a) => a.userId === userId)?.status ?? null;

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** Ano, mês, dia, hora e minuto no fuso indicado (por omissão, o do aparelho). */
function partes(d: Date, timeZone?: string) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, hora: `${p.hour}:${p.minute}` };
}

/** "Sexta, 19 de dezembro", "21:00", "daqui a 6 dias" e "Sex 19" para a prontidão. */
export function quando(iso: string, agora = new Date(), timeZone?: string) {
  const alvo = partes(new Date(iso), timeZone);
  const hoje = partes(agora, timeZone);
  const diaAlvo = Date.UTC(alvo.y, alvo.m - 1, alvo.d);
  const dias = Math.round((diaAlvo - Date.UTC(hoje.y, hoje.m - 1, hoje.d)) / 86_400_000);
  const semana = DIAS[new Date(diaAlvo).getUTCDay()];
  const falta = dias === 0 ? 'hoje' : dias === 1 ? 'amanhã' : dias > 1 ? `daqui a ${dias} dias` : dias === -1 ? 'ontem' : `há ${-dias} dias`;
  return { dia: `${semana}, ${alvo.d} de ${MESES[alvo.m - 1]}`, hora: alvo.hora, falta, curto: `${semana.slice(0, 3)} ${alvo.d}` };
}

/** Quantos jogadores (sem o mestre) já têm ficha nesta campanha, e a ficha de cada um. */
export function estadoFichas(membros: Member[], fichas: Character[]) {
  const porDono = new Map<string, Character>();
  for (const f of fichas) if (f.ownerId && !porDono.has(f.ownerId)) porDono.set(f.ownerId, f);
  const jogadores = membros.filter((m) => m.role === 'jogador');
  return {
    prontas: jogadores.filter((m) => porDono.has(m.userId)).length,
    total: jogadores.length,
    de: (userId: string) => porDono.get(userId),
  };
}

/**
 * Data de uma sessão escrita à mão: dia "DD/MM" ou "DD/MM/AAAA" e hora "HH:MM" ou "21h", na hora local.
 * Sem ano, escolhe a próxima ocorrência. Devolve null se for inválida ou já tiver passado.
 */
export function dataHoraDe(dia: string, hora: string, agora = new Date()): string | null {
  const d = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/.exec(dia.trim());
  const h = /^(\d{1,2})(?:[:h](\d{2})?)?$/i.exec(hora.trim());
  if (!d || !h) return null;
  const [dd, mm] = [+d[1], +d[2]];
  const [hh, mi] = [+h[1], +(h[2] ?? 0)];
  if (hh > 23 || mi > 59) return null;
  const criar = (ano: number) => {
    const t = new Date(ano, mm - 1, dd, hh, mi);
    return t.getMonth() === mm - 1 && t.getDate() === dd ? t : null;
  };
  let t = criar(d[3] ? +d[3] : agora.getFullYear());
  if (t && !d[3] && t <= agora) t = criar(agora.getFullYear() + 1);
  return t && t > agora ? t.toISOString() : null;
}
