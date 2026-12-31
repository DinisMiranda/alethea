import { useEffect } from 'react';
import { ACESSIBILIDADE_PADRAO, escalaValida } from '@/lib/preferencias';
import { useProfile } from '@/lib/queries';
import { useTheme } from '@/theme';

/**
 * Aplica no aparelho as preferências guardadas no perfil (tema, tamanho do texto, negrito, contraste e animações),
 * quando o perfil chega ou muda. Assim a escolha segue a conta de um aparelho para o outro.
 */
export function PreferenciasSync() {
  const pref = useProfile().data?.preferences;
  const { setAparencia } = useTheme();
  useEffect(() => {
    if (!pref) return;
    const a = { ...ACESSIBILIDADE_PADRAO, ...pref.acessibilidade };
    setAparencia({
      ...(pref.tema ? { tema: pref.tema } : {}),
      escalaTexto: escalaValida(pref.tamanhoTexto),
      negrito: a.negrito,
      reduzirAnimacoes: a.reduzirAnimacoes,
      altoContraste: !!a.altoContraste,
    });
  }, [pref, setAparencia]);
  return null;
}
