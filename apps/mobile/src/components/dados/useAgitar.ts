/**
 * Abanar o telemóvel para lançar: lê o acelerómetro só com o ecrã Dados à frente e a app ativa.
 * (Na web não faz nada: useAgitar.web.ts.)
 */
import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Accelerometer } from 'expo-sensors';
import { criarDetetorAgitar } from '@/lib/dados/agitar';

export function useAgitar(ativo: boolean, aoComecar: () => void, aoAcabar: (lado: number) => void) {
  const fns = useRef({ aoComecar, aoAcabar });
  useEffect(() => { fns.current = { aoComecar, aoAcabar }; });

  useFocusEffect(useCallback(() => {
    if (!ativo) return;
    let sub: { remove: () => void } | null = null, vivo = true;
    const detetor = criarDetetorAgitar();
    const ligar = () => {
      if (sub || !vivo) return;
      Accelerometer.setUpdateInterval(50);
      sub = Accelerometer.addListener((a) => {
        const ev = detetor.amostra(a, Date.now());
        if (ev?.tipo === 'comecou') fns.current.aoComecar();
        else if (ev?.tipo === 'acabou') fns.current.aoAcabar(ev.lado);
      });
    };
    const desligar = () => { sub?.remove(); sub = null; };
    void Accelerometer.isAvailableAsync().then((ha) => { if (ha && AppState.currentState === 'active') ligar(); });
    // Em segundo plano não se lê o sensor (e um abanão a meio não fica pendurado).
    const estado = AppState.addEventListener('change', (s) => (s === 'active' ? ligar() : desligar()));
    return () => { vivo = false; desligar(); estado.remove(); };
  }, [ativo]));
}
