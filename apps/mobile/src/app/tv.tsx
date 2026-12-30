import { useWindowDimensions, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { CombateTv, DadoTvEcra, EsperaTv, LigacaoTv, MolduraTv } from '@/components/tv/Ecras';
import { escalaDoPalco, PALCO } from '@/lib/tv';
import { useTv } from '@/lib/useTv';
import { TemaEscuroFixo, useTheme } from '@/theme';

/** Vista TV (RF19): abre-se no browser da televisão, em /tv, sem iniciar sessão. Só mostra; quem conduz é o mestre, na app. */
export default function Tv() {
  return <TemaEscuroFixo><Palco /></TemaEscuroFixo>;
}

function Palco() {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const { codigo, mesa, opcoes, combate, dado, semLigacao } = useTv();
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });

  const [estado, ecra] = !mesa ? ['Aguarda ligação', <LigacaoTv key="t1" codigo={codigo} />]
    : dado && opcoes.dados ? ['Resultado da jogada', <DadoTvEcra key="t4" d={dado} />]
    : combate?.estado === 'ativo' ? [mesa.nome, <CombateTv key="t3" c={combate} opcoes={opcoes} />]
    : ['Mesa em espera', <EsperaTv key="t2" mesa={mesa} aPreparar={!!combate} />];

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: colors.superficie.fundo }}>
      <View style={{ width: PALCO.largura, height: PALCO.altura, flexShrink: 0, transform: [{ scale: escalaDoPalco(width, height) }] }}>
        <MolduraTv estado={semLigacao ? 'Sem ligação, a tentar outra vez' : estado as string}>{ecra}</MolduraTv>
      </View>
    </View>
  );
}
