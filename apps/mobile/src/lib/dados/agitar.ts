/**
 * Abanar o telemóvel para lançar os dados: lê as amostras do acelerómetro (em g, com a gravidade) e
 * diz quando começou a abanar e quando parou. Sem sensores aqui, para se poder testar.
 */
export type Amostra = { x: number; y: number; z: number };
export type EventoAgitar = { tipo: 'comecou' } | { tipo: 'acabou'; lado: number };

/** Desvio de 1 g que conta como abanão (~1,9 g ou mais). Andar ou pousar o telemóvel fica abaixo. */
const FORTE = 0.9;
/** Ainda a abanar enquanto houver desvios acima disto. */
const FRACO = 0.45;
/** Dois abanões fortes dentro deste tempo começam (um só é uma pancada). */
const JANELA = 450;
/** Sem abanões durante este tempo: parou, e os dados saem. */
const PAROU = 250;
/** Quem abana sem parar lança na mesma. */
const MAXIMO = 3000;
/** Depois de lançar, ignora o resto do movimento (o braço ainda a parar) e espera que o telemóvel pare. */
const PAUSA = 700;

export function criarDetetorAgitar() {
  let fortes: number[] = [];
  let inicio: number | null = null, ultimoForte = 0, fimEm = -Infinity, lado = 0;
  /** Depois de lançar fica desarmado até o telemóvel estar parado (e passada a pausa). */
  let armado = true, paradoDesde: number | null = null;

  const acabar = (t: number): EventoAgitar => {
    inicio = null; fortes = []; fimEm = t; armado = false; paradoDesde = null;
    return { tipo: 'acabou', lado: Math.max(-1, Math.min(1, lado)) };
  };

  return {
    amostra(a: Amostra, t: number): EventoAgitar | null {
      const desvio = Math.abs(Math.hypot(a.x, a.y, a.z) - 1);
      if (!armado) {
        if (desvio >= FRACO) paradoDesde = null;
        else paradoDesde ??= t;
        if (t - fimEm >= PAUSA && paradoDesde !== null && t - paradoDesde >= PAROU) armado = true;
        return null;
      }

      if (inicio === null) {
        if (desvio < FORTE) return null;
        fortes = fortes.filter((f) => t - f <= JANELA).concat(t);
        lado = a.x / 2.5;
        if (fortes.length < 2) return null;
        inicio = t; ultimoForte = t;
        return { tipo: 'comecou' };
      }

      if (desvio >= FRACO) { ultimoForte = t; if (desvio >= FORTE) lado = a.x / 2.5; }
      if (t - ultimoForte >= PAROU || t - inicio >= MAXIMO) return acabar(t);
      return null;
    },
  };
}
