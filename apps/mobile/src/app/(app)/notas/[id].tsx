import { ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { NotaForm } from '@/components/NotaForm';
import { Header, Screen, Text } from '@/components/ui';
import { api } from '@/lib/api';
import type { Note } from '@/lib/types';
import { useTheme } from '@/theme';

export default function EditarNota() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isError } = useQuery({ queryKey: ['notes', id], queryFn: () => api<Note>(`/notes/${id}`) });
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
