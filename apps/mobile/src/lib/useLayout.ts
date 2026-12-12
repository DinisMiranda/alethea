import { useWindowDimensions } from 'react-native';
import { classeDe, colunasPara, temRail, type Classe } from './layout';

/** Classe de largura atual; reage a rodar o iPad, ao Split View e a redimensionar o browser. */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const classe: Classe = classeDe(width);
  return {
    width,
    height,
    classe,
    compacto: classe === 'compacto',
    rail: temRail(classe),
    escolher: <T,>(valores: { compacto: T; medio?: T; largo?: T }) => colunasPara(classe, valores),
  };
}
