import type { DadoDef } from '@/lib/dados/mao';
import type { CoresMesa, EstadoMesa, Motor } from './motor';

/** O que o ecrã Dados dá à mesa 3D (igual na web e no telemóvel). */
export type PropsMesaGL = {
  cores: CoresMesa;
  /** Cor do feltro (no telemóvel o GL pinta-a; na web o feltro é a View por trás do canvas transparente). */
  feltro: string;
  tema: string;
  limite: number;
  compacto: boolean;
  reduzirMovimento: () => boolean;
  aoAgarrar: () => Promise<DadoDef[]>;
  aoAssentar: () => void;
  aoErro: (erro: unknown) => void;
  aoEstado: (estado: EstadoMesa) => void;
  /** O motor está pronto (null: não há GL e a mesa passa a 2D; undefined: o motor foi destruído e outro vem a caminho). */
  aoPronto: (motor: Motor | null | undefined) => void;
  /** Texto para o leitor de ecrã e para o foco do teclado. */
  rotulo: string;
  /** Sem dados na mão ou a meio de um lançamento: ativar a mesa não faz nada. */
  desativada: boolean;
};
