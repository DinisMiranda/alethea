import { Redirect, useLocalSearchParams } from 'expo-router';

/** Destino do link do convite (alethea://campanhas/entrar?codigo=…): abre a lista com o código já escrito. */
export default function Entrar() {
  const { codigo } = useLocalSearchParams<{ codigo?: string }>();
  return <Redirect href={{ pathname: '/campanhas', params: codigo ? { codigo } : {} }} />;
}
