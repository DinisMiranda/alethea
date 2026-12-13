import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { spacing } from '@alethea/tokens';
import { Button, Header, Interruptor, ListRow, Rotulo, Screen, Sheet, Text, TextField } from '@/components/ui';
import { erroDe } from '@/lib/api';
import { useGuardarPerfil, useProfile } from '@/lib/queries';
import { SISTEMAS } from '@/lib/sistemas';

/** P3 · Sistemas de jogo: os que jogas aparecem primeiro ao criar campanhas e personagens. */
export default function Sistemas() {
  const perfil = useProfile();
  const guardar = useGuardarPerfil();
  const [novo, setNovo] = useState<string | null>(null);
  const meus = perfil.data?.preferences?.sistemas ?? [];
  const sugeridos: string[] = SISTEMAS.map((s) => s.nome).filter((n) => n !== 'Sistema próprio');
  const proprios = meus.filter((m) => !sugeridos.includes(m));

  const gravar = (lista: string[]) => guardar.mutate({ preferences: { sistemas: lista } });
  const alternar = (nome: string, ligado: boolean) => gravar(ligado ? [...new Set([...meus, nome])] : meus.filter((m) => m !== nome));
  const linha = (nome: string, descricao?: string) => {
    const ligado = meus.includes(nome);
    return (
      <ListRow key={nome} title={nome} subtitle={descricao} accessibilityRole="switch" accessibilityState={{ checked: ligado }}
        onPress={() => alternar(nome, !ligado)} right={<Interruptor value={ligado} label={nome} decorativo />} />
    );
  };

  return (
    <Screen largura="texto">
      <Header title="Sistemas de jogo" back align="centro" />
      <ScrollView contentContainerStyle={{ gap: spacing.l, paddingBottom: spacing.xl }}>
        <Text variant="corpo/s" tone="secundario">Escolhe os sistemas que jogas. Aparecem primeiro quando crias campanhas e personagens.</Text>
        <View>
          <Rotulo>Sistemas</Rotulo>
          {SISTEMAS.filter((s) => s.nome !== 'Sistema próprio').map((s) => linha(s.nome, s.descricao))}
          {proprios.map((n) => linha(n, 'Adicionado por ti'))}
        </View>
        <Button label="+ Adicionar outro sistema" variant="contorno" size="m" onPress={() => setNovo('')} />
        {guardar.error ? <Text variant="corpo/s" tone="perigo">{erroDe(guardar.error)}</Text> : null}
      </ScrollView>

      <Sheet visible={novo !== null} title="Outro sistema" onClose={() => setNovo(null)}>
        <TextField label="Nome do sistema" placeholder="Ex.: Mausritter" value={novo ?? ''} onChangeText={setNovo} maxLength={40} autoFocus />
        <Button label="Adicionar" size="m" disabled={!novo?.trim()}
          onPress={() => { const n = novo!.trim(); if (!meus.includes(n)) gravar([...meus, n]); setNovo(null); }} />
      </Sheet>
    </Screen>
  );
}
