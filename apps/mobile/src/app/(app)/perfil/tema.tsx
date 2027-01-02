import { ScrollView, View } from 'react-native';
import { spacing } from '@alethea/tokens';
import { Header, Interruptor, ListRow, Rotulo, Screen, Segmented, Text } from '@/components/ui';
import { erroDe } from '@/lib/api';
import { ACESSIBILIDADE_PADRAO, ESCALAS, juntarAcessibilidade } from '@/lib/preferencias';
import { useGuardarPerfil, useProfile } from '@/lib/queries';
import type { Acessibilidade, Preferences } from '@/lib/types';
import { useTheme } from '@/theme';

type Tema = NonNullable<Preferences['tema']>;

function Opcao({ titulo, subtitulo, valor, onChange }: { titulo: string; subtitulo?: string; valor: boolean; onChange: (v: boolean) => void }) {
  return (
    <ListRow title={titulo} subtitle={subtitulo} accessibilityRole="switch" accessibilityState={{ checked: valor }} onPress={() => onChange(!valor)}
      right={<Interruptor value={valor} onChange={onChange} label={titulo} decorativo />} />
  );
}

/** P12 · Tema e acessibilidade: aplicado logo no aparelho e guardado na conta. */
export default function TemaAcessibilidade() {
  const { aparencia, setAparencia } = useTheme();
  const perfil = useProfile();
  const guardar = useGuardarPerfil();
  const acess: Acessibilidade = { ...ACESSIBILIDADE_PADRAO, ...perfil.data?.preferences?.acessibilidade };

  const mudarTema = (tema: Tema) => { setAparencia({ tema }); guardar.mutate({ preferences: { tema } }); };
  const mudarEscala = (v: string) => { const n = Number(v); setAparencia({ escalaTexto: n }); guardar.mutate({ preferences: { tamanhoTexto: n } }); };
  const mudarAcess = (m: Partial<Acessibilidade>) => {
    const { vibrarDados: _, ...visual } = m; // o resto vê-se logo; a vibração só se lê ao lançar
    setAparencia(visual);
    guardar.mutate({ preferences: { acessibilidade: juntarAcessibilidade(acess, m) } });
  };

  return (
    <Screen largura="texto">
      <Header title="Tema e acessibilidade" back align="centro" />
      <ScrollView contentContainerStyle={{ gap: spacing.l, paddingBottom: spacing.xl }}>
        <View style={{ gap: spacing.xs }}>
          <Rotulo>Tema</Rotulo>
          <Segmented variant="contido" label="Tema" value={aparencia.tema} onChange={mudarTema}
            options={[{ value: 'escuro', label: 'Escuro' }, { value: 'claro', label: 'Claro' }, { value: 'automatico', label: 'Automático' }]} />
          <Text variant="corpo/s" tone="secundario">Escuro para a mesa à luz da vela; automático segue o aparelho.</Text>
        </View>

        <View style={{ gap: spacing.xs }}>
          <Rotulo>Tamanho do texto</Rotulo>
          <Segmented variant="contido" label="Tamanho do texto" value={String(aparencia.escalaTexto)} onChange={mudarEscala}
            options={ESCALAS.map((e) => ({ value: String(e), label: `${Math.round(e * 100)}%` }))} />
          <Text variant="corpo/m">Assim fica o texto das fichas e das notas.</Text>
        </View>

        <View>
          <Rotulo>Acessibilidade</Rotulo>
          <Opcao titulo="Reduzir animações" subtitulo="Menos movimento nos dados e nos menus" valor={acess.reduzirAnimacoes} onChange={(v) => mudarAcess({ reduzirAnimacoes: v })} />
          <Opcao titulo="Texto em negrito" valor={acess.negrito} onChange={(v) => mudarAcess({ negrito: v })} />
          <Opcao titulo="Vibrar ao rolar dados" valor={acess.vibrarDados} onChange={(v) => mudarAcess({ vibrarDados: v })} />
          <Opcao titulo="Alto contraste" subtitulo="Texto e linhas mais fortes, nos dois temas" valor={!!acess.altoContraste} onChange={(v) => mudarAcess({ altoContraste: v })} />
        </View>
        {guardar.error ? <Text variant="corpo/s" tone="perigo">{erroDe(guardar.error)}</Text> : null}
      </ScrollView>
    </Screen>
  );
}
