/**
 * Atlas de um dado desenhado num canvas 2D (web): uma célula por face com o friso e o número, e uma
 * célula livre só com a cor do corpo (para os chanfros). No telemóvel usam-se os PNG gerados a partir
 * deste mesmo desenho (assets/dados/, ver o README de lá).
 */
import type { CorDado } from '@alethea/tokens';
import { fonts } from '@alethea/tokens';
import { rotulo, type Variante } from '@/lib/dados/mao';
import type { Solido } from '@/lib/dados/solidos';

const TAMANHO_TEXTO = { d4: 0.2, d6: 0.5, d8: 0.5, d10: 0.36, d12: 0.4, d20: 0.36 } as const;

export function desenharAtlas(ctx: CanvasRenderingContext2D, s: Solido, variante: Variante, paleta: CorDado, C: number) {
  const largura = s.colunas * C, altura = s.linhas * C;
  ctx.fillStyle = paleta.corpo;
  ctx.fillRect(0, 0, largura, altura);
  const k = (0.44 * C) / s.raioFace;
  const tamanho = TAMANHO_TEXTO[s.tipo] * C;
  s.F.forEach((f, fi) => {
    const cx = ((fi % s.colunas) + 0.5) * C, cy = (Math.floor(fi / s.colunas) + 0.5) * C;
    const p2 = (m: number) => { const w = s.V[m].clone().sub(f.c); return [cx + w.dot(f.x) * k, cy - w.dot(f.y) * k]; };
    // Fio interior: lembra o friso gravado dos dados de osso.
    ctx.save();
    ctx.beginPath();
    f.idx.forEach((m, i) => {
      const [x, y] = p2(m), xx = cx + (x - cx) * 0.8, yy = cy + (y - cy) * 0.8;
      if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy);
    });
    ctx.closePath();
    ctx.strokeStyle = paleta.friso; ctx.lineWidth = C / 85; ctx.globalAlpha = 0.55; ctx.stroke();
    ctx.restore();
    ctx.fillStyle = paleta.tinta; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const escrever = (texto: string, x: number, y: number, ang: number, t: number) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.font = `${t * (texto.length > 1 ? 0.78 : 1)}px ${fonts.goticaSemiBold}`;
      ctx.fillText(texto, 0, t * 0.06);
      if (texto === '6' || texto === '9') ctx.fillRect(-t * 0.16, t * 0.42, t * 0.32, t * 0.06); // distingue 6 de 9
      ctx.restore();
    };
    if (s.tipo === 'd4') {
      // Cada face mostra os valores dos seus cantos; lê-se o que fica no vértice de cima.
      for (const m of f.idx) {
        const [vx, vy] = p2(m);
        escrever(`${m + 1}`, cx + (vx - cx) * 0.58, cy + (vy - cy) * 0.58, Math.atan2(vx - cx, -(vy - cy)), tamanho * 1.3);
      }
    } else escrever(rotulo(variante, s.valores[fi]), cx, cy, 0, tamanho);
  });
}
