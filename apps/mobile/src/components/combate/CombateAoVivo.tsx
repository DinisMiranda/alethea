import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { API_URL } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ligarCombate, useAoVivo } from '@/lib/combateAoVivo';
import { useLigacao } from '@/lib/ligacao';
import { queryClient } from '@/lib/queryClient';
import { receberCombate } from '@/lib/useCombate';

/** Mantém uma ligação ao combate da campanha que se está a seguir. No telemóvel, em segundo plano, fecha-a. */
export function CombateAoVivo() {
  const token = useAuth((s) => s.token);
  const campanha = useAoVivo((s) => s.campanha);
  const emLinha = useLigacao((s) => s.emLinha);
  const [aberta, setAberta] = useState(true);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const s = AppState.addEventListener('change', (e) => { if (e !== 'inactive') setAberta(e === 'active'); });
    return () => s.remove();
  }, []);

  useEffect(() => {
    if (!token || !campanha || !emLinha || !aberta) return;
    return ligarCombate({
      apiUrl: API_URL, token, campaignId: campanha,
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
