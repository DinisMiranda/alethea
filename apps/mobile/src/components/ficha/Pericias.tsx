import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { fonts, spacing } from '@alethea/tokens';
import { Button, ChipRow, Segmented, Sheet, Text } from '@/components/ui';
import { type DadoDef, planoDoTeste } from '@/lib/dados/mao';
import { descreverTeste } from '@/lib/ficha';
import type { Sistema } from '@/lib/sistemas';
import { explicarTeste } from '@/lib/sistemas/termos';
import { modificador } from '@/lib/sistemas/dnd5e/regras';
import type { Character, RollBody, Skill } from '@/lib/types';
import { useTheme } from '@/theme';
import { Marcas } from './Recursos';

const sinal = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '+0');

/** Linha de perícia com a notação do sistema à direita. Tocar abre a Sheet de teste. */
export function PericiaLinha({ sistema, ficha, pericia, onPress }: { sistema: Sistema; ficha: Character; pericia: Skill; onPress?: () => void }) {
  const { colors } = useTheme();
  const attr = pericia.atributo ? ficha.attributes?.[pericia.atributo] : undefined;
  let direita: React.ReactNode;
  let lido: string;
  if (sistema.id === 'vtm5') {
    direita = <Marcas forma="pontos" atual={pericia.bonus} maximo={5} chave={pericia.nome} />;
    lido = `${pericia.bonus} de 5`;
  } else if (sistema.id === 'coc7') {
    direita = (
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs }}>
        <Text variant="corpo/xs" tone="secundario">½ {Math.floor(pericia.bonus / 2)} · ⅕ {Math.floor(pericia.bonus / 5)}</Text>
        <Text variant="corpo/m" style={{ fontFamily: fonts.textoBold, minWidth: 48, textAlign: 'right' }}>{pericia.bonus} %</Text>
      </View>
    );
    lido = `${pericia.bonus} por cento`;
  } else if (sistema.id === 'ordem') {
    const dado = attr === undefined ? '–' : attr > 0 ? `${attr}d20` : '2d20 ↓';
    direita = (
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs }}>
        <Text variant="corpo/xs" tone="secundario">{pericia.bonus ? `treino ${sinal(pericia.bonus)}` : '–'}</Text>
        <Text variant="corpo/m" style={{ fontFamily: fonts.textoBold, minWidth: 56, textAlign: 'right' }}>{dado}</Text>
      </View>
    );
    lido = `${dado}${pericia.bonus ? `, ${sinal(pericia.bonus)}` : ''}`;
  } else {
    const mod = attr === undefined ? 0 : sistema.id === 'dnd5e' ? modificador(attr) : attr;
    const total = mod + pericia.bonus;
    direita = (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s }}>
        <View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, borderColor: colors.borda.marca,
          backgroundColor: pericia.treinada || pericia.bonus > 0 ? colors.superficie.marca : 'transparent' }} />
        <Text variant="corpo/m" style={{ fontFamily: fonts.textoBold, minWidth: 36, textAlign: 'right' }}>{sinal(total)}</Text>
      </View>
    );
    lido = `${sinal(total)}${pericia.treinada || pericia.bonus > 0 ? ', com proficiência' : ''}`;
  }
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : 'text'} accessibilityLabel={`${pericia.nome}, ${lido}`}
      accessibilityHint={onPress ? 'Abre o teste' : undefined}
      style={({ pressed }) => ({ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.s, paddingHorizontal: spacing.xxs,
        borderBottomWidth: 1, borderBottomColor: colors.borda.subtil, opacity: pressed ? 0.6 : 1 })}>
      <Text variant="corpo/m" style={{ flex: 1 }} numberOfLines={1}>
        {pericia.nome}{pericia.atributo ? <Text variant="corpo/xs" tone="secundario">{`  ${pericia.atributo}`}</Text> : null}
      </Text>
      {direita}
    </Pressable>
  );
}

export type AlvoTeste = { pericia?: Skill; atributo: string };
const CDS = [5, 10, 15, 20, 25, 30];

/** Opções do teste conforme o modo do sistema, e o que se vai lançar. */
/** O teste vai para a mesa dos Dados: com o pedido segue o que mostrar na mão antes do resultado. */
export type MaoDoTeste = { resumo: string; plano: DadoDef[] };

export function SheetTeste({ sistema, ficha, alvo, onClose, onLancar }: {
  sistema: Sistema; ficha: Character; alvo: AlvoTeste; onClose: () => void; onLancar: (b: RollBody, mao: MaoDoTeste) => void;
}) {
  const modo = sistema.resolucao.modo;
  const [vantagem, setVantagem] = useState<'normal' | 'vantagem' | 'desvantagem'>('normal');
  const [cd, setCd] = useState('sem');
  const [dados, setDados] = useState(0);
  const [atributo, setAtributo] = useState(alvo.atributo);
  const [dificuldade, setDificuldade] = useState('2');
  const valor = ficha.attributes?.[atributo] ?? 0;
  const bonus = alvo.pericia?.bonus ?? 0;
  const fome = ficha.resources?.fome?.atual ?? 0;
  const resumo = descreverTeste(sistema.id, valor, bonus, {
    vantagem: vantagem === 'normal' ? undefined : vantagem, fome, pericia: !!alvo.pericia, dadosBonus: dados,
  });
  const nomeDados = ['2 de penalização', '1 de penalização', 'Normal', '1 de bónus', '2 de bónus'];

  const explicacao = explicarTeste(sistema, atributo, alvo.pericia?.nome);
  const plano = planoDoTeste(modo, { valor, bonus, fome, vantagem, dadosBonus: dados });
  const lancar = () => {
    const mao = { resumo, plano };
    const base: RollBody = { characterId: ficha.id, attribute: atributo, skill: alvo.pericia?.nome, label: alvo.pericia?.nome ?? atributo };
    if (modo === 'd20' || modo === 'ordem') {
      onLancar({ ...base, ...(modo === 'd20' && vantagem !== 'normal' ? { advantage: vantagem } : {}), ...(cd !== 'sem' ? { difficulty: Number(cd) } : {}) }, mao);
    } else if (modo === 'd100') {
      onLancar({ ...base, ...(dados > 0 ? { bonusDice: dados } : dados < 0 ? { penaltyDice: -dados } : {}) }, mao);
    } else {
      onLancar({ ...base, difficulty: Number(dificuldade) }, mao);
    }
  };

  return (
    <Sheet visible title={alvo.pericia?.nome ?? atributo} onClose={onClose}>
      <Text variant="corpo/m" tone="marca" align="center">{resumo}</Text>
      {explicacao ? <Text variant="corpo/s" tone="secundario" align="center">{explicacao}</Text> : null}
      {modo === 'd20' ? (
        <Segmented variant="contido" label="Vantagem" value={vantagem} onChange={setVantagem}
          options={[{ value: 'desvantagem', label: 'Desvantagem' }, { value: 'normal', label: 'Normal' }, { value: 'vantagem', label: 'Vantagem' }]} />
      ) : null}
      {modo === 'd20' || modo === 'ordem' ? (
        <View style={{ gap: spacing.xxs }}>
          <Text variant="corpo/xs">{modo === 'ordem' ? 'Dificuldade (DT)' : 'Classe de Dificuldade (CD)'}</Text>
          <ChipRow value={cd} onChange={setCd} options={[{ value: 'sem', label: 'Sem' }, ...CDS.map((n) => ({ value: String(n), label: String(n) }))]} />
        </View>
      ) : null}
      {modo === 'd100' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.s }}>
          <Button label="−" accessibilityLabel={dados > 0 ? 'Menos um dado de bónus' : 'Mais um dado de penalização'} variant="contorno" size="m" disabled={dados <= -2} onPress={() => setDados((d) => d - 1)} />
          <Text variant="corpo/m" align="center" style={{ flex: 1 }} accessibilityLiveRegion="polite">{nomeDados[dados + 2]}</Text>
          <Button label="+" accessibilityLabel={dados < 0 ? 'Menos um dado de penalização' : 'Mais um dado de bónus'} variant="contorno" size="m" disabled={dados >= 2} onPress={() => setDados((d) => d + 1)} />
        </View>
      ) : null}
      {modo === 'pool' ? (
        <View style={{ gap: spacing.xs }}>
          <Text variant="corpo/xs">Atributo</Text>
          <ChipRow value={atributo} onChange={setAtributo} options={Object.keys(ficha.attributes ?? {}).map((a) => ({ value: a, label: a }))} />
          {fome ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
              <Marcas forma="quadrados" atual={fome} maximo={fome} chave="fome" />
              <Text variant="corpo/s" tone="secundario" style={{ flex: 1 }}>Fome {fome}: {fome === 1 ? 'um dos dados é' : `${fome} dos dados são`} de Fome.</Text>
            </View>
          ) : null}
          <Text variant="corpo/xs">Sucessos precisos</Text>
          <ChipRow value={dificuldade} onChange={setDificuldade} options={[1, 2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: String(n) }))} />
        </View>
      ) : null}
      <Button label="Lançar na mesa" size="m" onPress={lancar} />
    </Sheet>
  );
}
