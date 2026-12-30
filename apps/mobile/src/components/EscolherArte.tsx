import { Image, Pressable, ScrollView, View } from 'react-native';
import { radius, spacing } from '@alethea/tokens';
import { refArte, type TipoArte } from '@/lib/arte';
import { CATALOGO } from '@/lib/arteCatalogo';
import { useTheme } from '@/theme';
import { Button, Sheet } from './ui';
import { estado } from '@/lib/estadoAcessivel';

/**
 * Escolher uma imagem da biblioteca da app (não há upload): retratos para personagens e perfil,
 * capas para campanhas. Devolve a referência alethea://tipo/id.
 */
export function EscolherArte({ tipo, visible, valor, onEscolher, onClose }: {
  tipo: Extract<TipoArte, 'retratos' | 'capas'>;
  visible: boolean;
  valor?: string | null;
  onEscolher: (ref: string | null) => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const retrato = tipo === 'retratos';
  const largura = retrato ? 96 : 150;
  const altura = retrato ? 128 : 90;

  return (
    <Sheet visible={visible} posicao="fundo" title={retrato ? 'Escolher retrato' : 'Escolher capa'} onClose={onClose}>
      <ScrollView style={{ maxHeight: 380 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s, justifyContent: 'center' }}>
        {CATALOGO[tipo].map((item) => {
          const ref = refArte(tipo, item.id);
          const ativo = ref === valor;
          return (
            <Pressable key={item.id} accessibilityRole="radio" accessibilityLabel={item.descricao || item.id} {...estado({ checked: ativo })}
              onPress={() => { onEscolher(ref); onClose(); }}
              style={({ pressed }) => ({ borderRadius: radius.s, borderWidth: 2, borderColor: ativo ? colors.borda.marca : 'transparent', padding: 2, opacity: pressed ? 0.8 : 1 })}>
              <Image source={item.fonte} accessibilityIgnoresInvertColors style={{ width: largura, height: altura, borderRadius: radius.s - 2 }} resizeMode="cover" />
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={{ gap: spacing.xs }}>
        {valor ? <Button label="Sem imagem" variant="suave" size="m" onPress={() => { onEscolher(null); onClose(); }} /> : null}
        <Button label="Cancelar" variant="contorno" size="m" onPress={onClose} />
      </View>
    </Sheet>
  );
}
