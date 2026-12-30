import type { Combate, Combatente, DadoTv, Role } from './types';

/** Vista TV (T1 a T4): o que se decide sem React, para os testes. */

/** O desenho é de 1920 × 1080; metade disso deixa usar os tamanhos de texto dos tokens, e o palco cresce até encher a TV. */
export const PALCO = { largura: 960, altura: 540 } as const;
export const escalaDoPalco = (largura: number, altura: number) => Math.min(largura / PALCO.largura, altura / PALCO.altura);

/** Quanto tempo fica um lançamento no ecrã. */
export const TEMPO_DADO = 7000;

/** As linhas que cabem, com quem joga sempre à vista e, se der, quem joga a seguir. */
export function janela(c: Combate, cabem: number): { linhas: Combatente[]; antes: number; depois: number } {
  const n = c.combatentes.length;
  if (n <= cabem) return { linhas: c.combatentes, antes: 0, depois: 0 };
  const vez = Math.max(0, c.combatentes.findIndex((p) => p.id === c.turno));
  const inicio = Math.min(Math.max(0, vez - 1), n - cabem);
  return { linhas: c.combatentes.slice(inicio, inicio + cabem), antes: inicio, depois: n - inicio - cabem };
}

/** "Severian · Furtividade", ou só quem lançou num lançamento livre. */
export const tituloDado = (d: DadoTv) => [d.quem, d.label].filter(Boolean).join(' · ');

/** Jogadores da mesa para o ecrã de espera, com o mestre primeiro. */
export const membrosDaMesa = (membros: { nome: string; papel: Role }[]) =>
  [...membros].sort((a, b) => Number(b.papel === 'mestre') - Number(a.papel === 'mestre'));

/** Só os algarismos do código, até quatro. */
export const limparCodigo = (t: string) => t.replace(/\D/g, '').slice(0, 4);
