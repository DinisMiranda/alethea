import { useLocalSearchParams } from 'expo-router';
import { NotaForm } from '@/components/NotaForm';

export default function NovaNota() {
  const { campanha } = useLocalSearchParams<{ campanha?: string }>();
  return <NotaForm campanhaInicial={campanha} />;
}
