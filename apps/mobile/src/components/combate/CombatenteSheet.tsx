import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { UserMinus } from 'lucide-react-native';
import { spacing } from '@alethea/tokens';
import { Confirmar } from '@/components/Confirmar';
import { BarraProgresso, Button, Chip, Interruptor, ListRow, Segmented, Sheet, Text, TextField } from '@/components/ui';
import { erroDe } from '@/lib/api';
import { condicoesPara, inteiro, temCondicao, textoVida, trocarCondicao } from '@/lib/combate';
import type { Sistema } from '@/lib/sistemas';
import type { Combatente } from '@/lib/types';
import { mudarCombatente, mudarPv, useMudarCombate } from '@/lib/useCombate';

type Aba = 'vida' | 'condicoes' | 'mais';

/** Mudar um combatente. O mestre muda tudo; o jogador, só a vida da sua personagem. */
export function CombatenteSheet({ campaignId, p, sistema, mestre, onClose }: {
  campaignId: string; p: Combatente; sistema: Sistema; mestre: boolean; onClose: () => void;
}) {
  const temVida = typeof p.pvMaximo === 'number';
  const [aba, setAba] = useState<Aba>(temVida ? 'vida' : 'condicoes');
  const [aTirar, setATirar] = useState(false);
  const tirar = useMudarCombate(campaignId);

  if (aTirar) {
    return (
      <Confirmar Icon={UserMinus} titulo={`Tirar ${p.nome}?`} texto={p.characterId ? 'Sai deste combate. A ficha continua na campanha.' : 'Sai deste combate, com os PV e as condições que tinha.'}
        acao="Tirar do combate" aCorrer={tirar.isPending} erro={erroDe(tirar.error)} onClose={() => setATirar(false)}
        onConfirmar={() => tirar.mutate({ repetir: true, pedido: () => ({ caminho: `/combatentes/${p.id}`, metodo: 'DELETE' }) }, { onSuccess: onClose })} />
    );
  }
  return (
    <Sheet visible title={p.nome} onClose={onClose}>
      {mestre ? (
        <Segmented<Aba> variant="contido" papel="tabs" label="O que mudar" value={aba} onChange={setAba}
          options={[...(temVida ? [{ value: 'vida' as const, label: 'Vida' }] : []), { value: 'condicoes', label: 'Condições' }, { value: 'mais', label: 'Mais' }]} />
      ) : null}
      {aba === 'vida' ? <Vida campaignId={campaignId} p={p} onFeito={onClose} />
        : aba === 'condicoes' ? <Condicoes campaignId={campaignId} p={p} sistema={sistema} />
        : <Mais campaignId={campaignId} p={p} onClose={onClose} onTirar={() => setATirar(true)} />}
    </Sheet>
  );
}

/** Escreve-se (ou toca-se) quanto e escolhe-se dano ou cura. */
function Vida({ campaignId, p, onFeito }: { campaignId: string; p: Combatente; onFeito: () => void }) {
  const [quanto, setQuanto] = useState('');
  const mudar = useMudarCombate(campaignId);
  const n = inteiro(quanto);
  const valido = n !== null && n > 0;
  const aplicar = (sinal: 1 | -1) => { if (valido) mudar.mutate(mudarPv(p.id, sinal * n), { onSuccess: onFeito }); };
  return (
    <>
      <View style={{ gap: spacing.xs }} accessibilityLiveRegion="polite">
        <Text variant="numero/m" align="center" tone="marca" accessibilityLabel={`${textoVida(p)} de vida`}>{p.pvAtual ?? 0} / {p.pvMaximo}</Text>
        <BarraProgresso atual={p.pvAtual ?? 0} maximo={p.pvMaximo ?? 0} label={`Vida de ${p.nome}`} />
      </View>
      <View style={{ gap: spacing.xs }}>
        <TextField label="Quanto?" placeholder="Ex.: 7" value={quanto} onChangeText={setQuanto} keyboardType="number-pad" maxLength={4} error={erroDe(mudar.error)} />
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.xs }}>
          {[1, 5, 10].map((v) => <Chip key={v} label={`+${v}`} onPress={() => setQuanto(String((n ?? 0) + v))} />)}
          {quanto ? <Chip label="Limpar" onPress={() => setQuanto('')} /> : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.s }}>
        <Button label="Dano" variant="perigo" size="m" style={{ flex: 1 }} disabled={!valido || mudar.isPending} onPress={() => aplicar(-1)} />
        <Button label="Curar" size="m" style={{ flex: 1 }} disabled={!valido || mudar.isPending} onPress={() => aplicar(1)} />
      </View>
    </>
  );
}

function Condicoes({ campaignId, p, sistema }: { campaignId: string; p: Combatente; sistema: Sistema }) {
  const [outra, setOutra] = useState('');
  const mudar = useMudarCombate(campaignId);
  const trocar = (nome: string) => mudar.mutate(mudarCombatente(p.id, (x) => ({ condicoes: trocarCondicao(x.condicoes, nome) })));
  const nova = outra.trim();
  return (
    <>
      <ScrollView style={{ maxHeight: 260, flexGrow: 0 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.xs }}>
          {condicoesPara(sistema, p.condicoes).map((nome) => <Chip key={nome} label={nome} active={temCondicao(p.condicoes, nome)} onPress={() => trocar(nome)} />)}
        </View>
      </ScrollView>
      <TextField label="Outra condição" placeholder="Ex.: Em chamas" value={outra} onChangeText={setOutra} maxLength={40} error={erroDe(mudar.error)} />
      <Button label="Juntar" variant="contorno" size="m" disabled={!nova || temCondicao(p.condicoes, nova) || mudar.isPending}
        onPress={() => mudar.mutate(mudarCombatente(p.id, (x) => ({ condicoes: temCondicao(x.condicoes, nova) ? x.condicoes : [...x.condicoes, nova] })), { onSuccess: () => setOutra('') })} />
    </>
  );
}

function Mais({ campaignId, p, onClose, onTirar }: { campaignId: string; p: Combatente; onClose: () => void; onTirar: () => void }) {
  const [iniciativa, setIniciativa] = useState(p.iniciativa === null ? '' : String(p.iniciativa));
  const mudar = useMudarCombate(campaignId);
  const valor = inteiro(iniciativa);
  const invalida = !!iniciativa.trim() && (valor === null || valor < -99 || valor > 999);
  return (
    <>
      <TextField label="Iniciativa" value={iniciativa} onChangeText={setIniciativa} keyboardType="numbers-and-punctuation" maxLength={4}
        error={invalida ? 'Escreve um número de −99 a 999.' : erroDe(mudar.error)} />
      <Button label="Guardar a iniciativa" variant="contorno" size="m" loading={mudar.isPending} disabled={invalida || valor === p.iniciativa}
        onPress={() => mudar.mutate({ repetir: true, pedido: () => ({ caminho: '/iniciativa', corpo: { valores: { [p.id]: valor } } }) }, { onSuccess: onClose })} />
      <View>
        <ListRow title="Os jogadores veem" subtitle={p.visivel ? 'Aparece na ordem da mesa' : 'Só tu vês, até o revelares'} accessibilityRole="switch" accessibilityState={{ checked: p.visivel }}
          onPress={() => mudar.mutate(mudarCombatente(p.id, (x) => ({ visivel: !x.visivel })))} right={<Interruptor value={p.visivel} label="Os jogadores veem" decorativo />} />
        {p.characterId ? <ListRow title="Abrir a ficha" chevron onPress={() => { onClose(); router.push(`/personagens/${p.characterId}`); }} /> : null}
        <ListRow title="Tirar do combate" titleTone="perigo" onPress={onTirar} />
      </View>
    </>
  );
}
