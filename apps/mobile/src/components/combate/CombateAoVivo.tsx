import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Vibration } from 'react-native';
import { API_URL } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { minhaVez } from '@/lib/combate';
import { ligarCombate, useAoVivo } from '@/lib/combateAoVivo';
import { useLigacao } from '@/lib/ligacao';
import { queryClient } from '@/lib/queryClient';
import { receberCombate, useCombate } from '@/lib/useCombate';

/**
 * Mantém uma ligação ao combate da campanha que se está a seguir. No telemóvel, em segundo plano, fecha-a.
 * Vibra quando chega a vez de quem está a jogar.
 */
export function CombateAoVivo() {
  const token = useAuth((s) => s.token);
  const eu = useAuth((s) => s.user?.id);
  const campanha = useAoVivo((s) => s.campanha);
  const emLinha = useLigacao((s) => s.emLinha);
  const ligado = useAoVivo((s) => s.ligado);
  const [aberta, setAberta] = useState(true);
  // De 5 em 5 segundos sem ligação ao vivo; de 30 em 30 com ela, porque uma ligação morta pode demorar a dar sinal.
  const { data: c } = useCombate(campanha ?? '', ligado ? 30_000 : 5_000);

  const vez = c && minhaVez(c, eu) ? `${c.id}:${c.ronda}:${c.turno}` : null;
  const avisada = useRef<string | null>(null);
  useEffect(() => {
    if (vez && vez !== avisada.current && Platform.OS !== 'web') Vibration.vibrate();
    avisada.current = vez;
  }, [vez]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const s = AppState.addEventListener('change', (e) => { if (e !== 'inactive') setAberta(e === 'active'); });
    return () => s.remove();
  }, []);

  useEffect(() => {
    if (!token || !campanha || !emLinha || !aberta) return;
    return ligarCombate({
      apiUrl: API_URL, apresentacao: { token, campaignId: campanha },
      aoReceber: (c) => receberCombate(campanha, c),
      aoMudarEstado: (ligado) => { if (useAoVivo.getState().campanha === campanha) useAoVivo.setState({ ligado }); },
      aoParar: () => {
        useAoVivo.getState().seguir(null);
        // O pedido seguinte diz porquê: sessão terminada ou campanha a que já não se pertence.
        void queryClient.invalidateQueries({ queryKey: ['combates', campanha] });
        void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      },
    });
  }, [token, campanha, emLinha, aberta]);

  // Terminar a sessão desmonta isto: a conta seguinte começa sem seguir nada.
  useEffect(() => () => useAoVivo.getState().seguir(null), []);

  return null;
}
