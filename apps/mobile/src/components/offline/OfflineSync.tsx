import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { focusManager, useQueryClient } from '@tanstack/react-query';
import { provarLigacao } from '@/lib/api';
import { emLinha, useLigacao } from '@/lib/ligacao';
import { useOffline } from '@/lib/offline/store';
import { sincronizar } from '@/lib/offline/sincronizar';

const INTERVALO = 10_000;

/** Sem ligação, vai espreitando o servidor; quando ele responde, envia o que ficou por enviar e atualiza os dados. */
export function OfflineSync() {
  const qc = useQueryClient();
  const ligado = useLigacao((s) => s.emLinha);
  const antes = useRef(ligado);

  useEffect(() => {
    const tentar = () => {
      if (AppState.currentState === 'background') return;
      if (useOffline.getState().pendentes.length) void sincronizar();
      else if (!emLinha()) void provarLigacao();
    };
    tentar();
    const t = setInterval(tentar, INTERVALO);
    const s = AppState.addEventListener('change', (estado) => {
      if (Platform.OS !== 'web') focusManager.setFocused(estado === 'active');
      if (estado === 'active') tentar();
    });
    return () => { clearInterval(t); s.remove(); };
  }, []);

  useEffect(() => {
    const voltou = ligado && !antes.current;
    antes.current = ligado;
    if (voltou) void sincronizar().then(() => qc.invalidateQueries());
  }, [ligado, qc]);

  return null;
}
