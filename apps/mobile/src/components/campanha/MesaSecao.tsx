import { View } from 'react-native';
import { router } from 'expo-router';
import { spacing } from '@alethea/tokens';
import { Button, ListRow } from '@/components/ui';
import { estadoFichas } from '@/lib/campanha';
import type { Character, Member } from '@/lib/types';
import { Secao } from './Secao';

/** Quem está na mesa e se cada jogador já tem ficha nesta campanha. */
export function MesaSecao({ campaignId, sistema, membros, fichas, eu, onLayout }: {
  campaignId: string; sistema: string; membros: Member[]; fichas: Character[]; eu?: string; onLayout?: (y: number) => void;
}) {
  const estado = estadoFichas(membros, fichas);
  const ordenados = [...membros].sort((a, b) => (a.role === b.role ? 0 : a.role === 'mestre' ? -1 : 1));
  return (
    <Secao titulo="Mesa" contagem={`${membros.length} na mesa`} onLayout={onLayout}>
      {ordenados.map((m) => {
        const tu = m.userId === eu;
        const nome = tu ? 'Tu' : (m.username ?? 'Jogador');
        if (m.role === 'mestre') return <ListRow key={m.userId} title={nome} subtitle="Mestre" meta="Mestre" />;
        const ficha = estado.de(m.userId);
        const detalhe = ficha ? [ficha.name, ficha.class, ficha.level ? `nível ${ficha.level}` : null].filter(Boolean).join(' · ') : 'Ainda sem personagem';
        return (
          <View key={m.userId}>
            <ListRow title={nome} subtitle={detalhe} meta={ficha ? 'Ficha pronta' : 'Sem ficha'} metaTone={ficha ? 'sucesso' : 'secundario'}
              chevron={!!ficha} onPress={ficha ? () => router.push(`/personagens/${ficha.id}`) : undefined} />
            {tu && !ficha ? (
              <View style={{ paddingVertical: spacing.xs }}>
                <Button label="Criar personagem" size="m" onPress={() => router.push({ pathname: '/personagens/nova', params: { campanha: campaignId, sistema } })} />
              </View>
            ) : null}
          </View>
        );
      })}
    </Secao>
  );
}
