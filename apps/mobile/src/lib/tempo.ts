/** "agora", "há 3 min", "há 2 h", "ontem", "há 4 dias": para o histórico de lançamentos. */
export function haQuanto(iso: string, agora = new Date()) {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const s = Math.max(0, (agora.getTime() - t) / 1000);
  if (s < 60) return 'agora';
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  const dias = Math.floor(s / 86400);
  return dias === 1 ? 'ontem' : `há ${dias} dias`;
}
