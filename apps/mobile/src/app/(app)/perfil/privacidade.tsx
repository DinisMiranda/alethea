import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { spacing } from '@alethea/tokens';
import { Header, ListRow, Rotulo, Screen, Text } from '@/components/ui';

/** Cada frase descreve o que os serviços fazem mesmo: se um mudar, muda aqui. */
const SECOES: { titulo: string; pontos: string[] }[] = [
  {
    titulo: 'Quem vê o quê',
    pontos: [
      'As tuas notas: só tu.',
      'As tuas fichas: tu e, se estiverem numa campanha, quem joga nela.',
      'Lançamentos numa campanha: toda a mesa. Fora de uma campanha: só tu.',
      'O diário: o mestre escreve, e a mesa vê o resumo das sessões e o que ele decidir mostrar.',
      'O teu email: só tu. A mesa conhece-te pelo nome de utilizador.',
    ],
  },
  {
    titulo: 'O que guardamos',
    pontos: [
      'O email, o nome de utilizador, o perfil e as preferências.',
      'As campanhas, fichas, notas, lançamentos e avisos que crias ou recebes.',
      'A palavra-passe fica cifrada de forma que nem nós a conseguimos ler.',
      'Não há anúncios nem seguimento.',
    ],
  },
  {
    titulo: 'Neste aparelho',
    pontos: [
      'Uma cópia do que já viste, para a app funcionar sem rede. É apagada quando terminas a sessão.',
      'As mudanças feitas sem rede que ainda não seguiram esperam aqui até voltares a entrar.',
      'Os lembretes das sessões são criados no aparelho.',
    ],
  },
  {
    titulo: 'Ao eliminar a conta',
    pontos: ['Apagamos o perfil, as fichas, as notas, os lançamentos, os avisos e as campanhas de que és mestre. Não há volta.'],
  },
];

/** P10 · Privacidade: só informação. O modelo não tem opções de visibilidade para ligar e desligar. */
export default function Privacidade() {
  return (
    <Screen largura="texto">
      <Header title="Privacidade" back align="centro" />
      <ScrollView contentContainerStyle={{ gap: spacing.l, paddingBottom: spacing.xl }}>
        {SECOES.map((s) => (
          <View key={s.titulo} style={{ gap: spacing.xs }}>
            <Rotulo>{s.titulo}</Rotulo>
            {s.pontos.map((p) => <Text key={p} variant="corpo/m">{p}</Text>)}
          </View>
        ))}
        <ListRow title="Eliminar a conta" subtitle="Em Conta e palavra-passe" chevron onPress={() => router.push('/perfil/conta')} />
      </ScrollView>
    </Screen>
  );
}
