import { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { fonts, spacing } from '@alethea/tokens';
import type { Sistema } from '@/lib/sistemas';
import { procurarTermos, termosDoSistema } from '@/lib/sistemas/termos';
import { Rotulo, SearchBar, Sheet, Text } from './ui';

/** Explicação dos termos (RF20): o que quer dizer cada palavra e sigla do sistema, com pesquisa. */
export function TermosSheet({ sistema, onClose }: { sistema: Sistema; onClose: () => void }) {
  const [texto, setTexto] = useState('');
  const { height } = useWindowDimensions();
  const grupos = procurarTermos(termosDoSistema(sistema), texto);

  return (
    <Sheet visible posicao="fundo" title="O que quer dizer?" onClose={onClose}>
      <View style={{ height: 51 }}>
        <SearchBar placeholder="Procurar um termo ou sigla" value={texto} onChangeText={setTexto} autoCorrect={false} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ height: Math.min(440, height * 0.5) }} contentContainerStyle={{ gap: spacing.l, paddingBottom: spacing.m }}>
        {!grupos.length ? <Text variant="corpo/s" tone="secundario" align="center">Nenhum termo com “{texto.trim()}”.</Text> : null}
        {grupos.map((g) => (
          <View key={g.titulo} style={{ gap: spacing.s }}>
            <Rotulo>{g.titulo}</Rotulo>
            {g.termos.map((t) => (
              <View key={t.nome} accessible accessibilityLabel={`${t.nome}${t.sigla ? `, ${t.sigla}` : ''}. ${t.descricao}`} style={{ gap: 2 }}>
                <Text variant="corpo/m" style={{ fontFamily: fonts.textoSemiBold }}>
                  {t.nome}{t.sigla ? <Text variant="corpo/s" tone="marca">{`  ${t.sigla}`}</Text> : null}
                </Text>
                <Text variant="corpo/s" tone="secundario">{t.descricao}</Text>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </Sheet>
  );
}
