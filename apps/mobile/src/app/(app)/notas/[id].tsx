import { ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { NotaForm } from '@/components/NotaForm';
import { Header, Screen, Text } from '@/components/ui';
import { useNote } from '@/lib/queries';
import { useTheme } from '@/theme';

export default function EditarNota() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isError } = useNote(id);
  if (!data) {
    return (
      <Screen>
        <Header title="Nota" back />
        {isError ? <Text tone="secundario">Não foi possível abrir esta nota.</Text> : <ActivityIndicator color={colors.icone.marca} />}
      </Screen>
    );
  }
  return <NotaForm nota={data} />;
}
