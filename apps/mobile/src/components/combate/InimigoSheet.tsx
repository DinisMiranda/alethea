import { useState } from 'react';
import { View } from 'react-native';
import { spacing } from '@alethea/tokens';
import { Button, ChipRow, Interruptor, ListRow, Sheet, Text, TextField } from '@/components/ui';
import { erroDe } from '@/lib/api';
import { iniciativaDeReforco, inteiro, nomesDeInimigos } from '@/lib/combate';
import { registosDe } from '@/lib/diario';
import { useDiario } from '@/lib/queries';
import type { SistemaId } from '@/lib/sistemas';
import type { Combate } from '@/lib/types';
import { useMudarCombate } from '@/lib/useCombate';

/** Juntar um ou vários inimigos iguais. As personagens do diário entram com um toque. */
export function InimigoSheet({ combate, sistema, onClose }: { combate: Combate; sistema: SistemaId; onClose: () => void }) {
  const [nome, setNome] = useState('');
  const [quantos, setQuantos] = useState('1');
  const [pv, setPv] = useState('');
  const [iniciativa, setIniciativa] = useState('');
  const [visivel, setVisivel] = useState(true);
  const juntar = useMudarCombate(combate.campaignId);
  const npcs = registosDe(useDiario(combate.campaignId).data, 'npc');

  const n = inteiro(quantos), vida = inteiro(pv), ini = inteiro(iniciativa);
  const erroQuantos = n === null || n < 1 || n > 20 ? 'De 1 a 20.' : undefined;
  const erroPv = pv.trim() && (vida === null || vida < 1) ? 'Um número a partir de 1.' : undefined;
  const erroIni = iniciativa.trim() && ini === null ? 'Um número inteiro.' : undefined;
  const aMeio = combate.estado === 'ativo';

  const guardar = () => juntar.mutate({
    repetir: true,
    pedido: (c) => ({
      caminho: '/combatentes',
      corpo: {
        combatentes: nomesDeInimigos(nome, n ?? 1, c.combatentes.map((p) => p.nome)).map((x) => {
          const valor = ini ?? (aMeio ? iniciativaDeReforco(sistema) : undefined);
          return { nome: x, visivel, ...(vida ? { pvMaximo: vida } : {}), ...(valor !== undefined ? { iniciativa: valor } : {}) };
        }),
      },
    }),
  }, { onSuccess: onClose });

  return (
    <Sheet visible title="Juntar inimigos" onClose={onClose}>
      <View style={{ gap: spacing.s }}>
        <TextField label="Nome" placeholder="Ex.: Goblin" value={nome} onChangeText={setNome} maxLength={56} error={erroDe(juntar.error)} />
        {npcs.length ? (
          <ChipRow label="Personagens do diário" value={nome} options={npcs.map((r) => ({ value: r.nome, label: r.nome }))}
            onChange={(v) => { setNome(v.slice(0, 56)); setVisivel(npcs.find((r) => r.nome === v)?.visivel ?? true); }} />
        ) : null}
        <View style={{ flexDirection: 'row', gap: spacing.s }}>
          <View style={{ flex: 1 }}><TextField label="Quantos" value={quantos} onChangeText={setQuantos} keyboardType="number-pad" maxLength={2} error={erroQuantos} /></View>
          <View style={{ flex: 1 }}><TextField label="PV" placeholder="Sem PV" value={pv} onChangeText={setPv} keyboardType="number-pad" maxLength={4} error={erroPv} /></View>
          <View style={{ flex: 1 }}><TextField label="Iniciativa" placeholder={aMeio && sistema !== 'coc7' ? 'Lançar' : '–'} value={iniciativa} onChangeText={setIniciativa} keyboardType="numbers-and-punctuation" maxLength={3} error={erroIni} /></View>
        </View>
        <Text variant="corpo/s" tone="secundario">Os jogadores não veem os PV: só se está ferido ou caído.</Text>
        <ListRow title="Os jogadores veem" subtitle={visivel ? 'Aparece na ordem da mesa' : 'Só tu vês, até o revelares'} accessibilityRole="switch" accessibilityState={{ checked: visivel }}
          onPress={() => setVisivel((v) => !v)} right={<Interruptor value={visivel} label="Os jogadores veem" decorativo />} />
      </View>
      <Button label={n && n > 1 ? `Juntar ${n}` : 'Juntar'} size="m" loading={juntar.isPending} disabled={!nome.trim() || !!erroQuantos || !!erroPv || !!erroIni} onPress={guardar} />
    </Sheet>
  );
}
