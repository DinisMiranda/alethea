import { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { spacing } from '@alethea/tokens';
import { Button, ChipRow, Rotulo, Sheet, TextField } from '@/components/ui';
import { api, erroDe } from '@/lib/api';
import { ler } from '@/lib/dados/expressao';
import { keys, useApiMutation } from '@/lib/queries';

const CIRCULOS = ['1', '2', '3', '4', '5'];
/** Uma fórmula de dados errada só se descobria ao lançar: avisa logo no formulário. */
const erroFormula = (t: string) => (t.trim() ? ler(t.trim()).erro ?? undefined : undefined);
const preenchidos = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).flatMap(([k, v]) => (v.trim() ? [[k, v.trim()]] : [])));

/** Acrescentar uma arma ou um ritual à ficha. Só o nome é obrigatório; os dados ficam prontos a lançar. */
export function NovoItem({ tipo, characterId, onClose }: { tipo: 'weapons' | 'rituals'; characterId: string; onClose: () => void }) {
  const { height } = useWindowDimensions();
  const arma = tipo === 'weapons';
  const [nome, setNome] = useState('');
  const [v, setV] = useState<Record<string, string>>({});
  const [circulo, setCirculo] = useState('1');
  const add = useApiMutation((b: object) => api(`/characters/${characterId}/${tipo}`, { method: 'POST', json: b }), [keys.character(characterId)]);
  const campo = (k: string, label: string, placeholder: string, extra?: { erro?: string; max?: number }) => (
    <TextField key={k} label={label} placeholder={placeholder} value={v[k] ?? ''} onChangeText={(t) => setV((x) => ({ ...x, [k]: t }))} maxLength={extra?.max ?? 40} error={extra?.erro} />
  );
  const formulas = arma ? ['dano'] : ['Normal', 'Discente', 'Verdadeiro'];
  const comErro = formulas.some((k) => erroFormula(v[k] ?? ''));

  const guardar = () => {
    const { Normal = '', Discente = '', Verdadeiro = '', ...resto } = v;
    const body = arma ? { nome: nome.trim(), ...preenchidos(resto) }
      : { nome: nome.trim(), circulo: Number(circulo), ...preenchidos(resto), formulas: preenchidos({ Normal, Discente, Verdadeiro }) };
    add.mutate(body, { onSuccess: onClose });
  };

  return (
    <Sheet visible title={arma ? 'Nova arma' : 'Novo ritual'} onClose={onClose}>
      <ScrollView style={{ maxHeight: height * 0.5, flexGrow: 0 }} contentContainerStyle={{ gap: spacing.m }} keyboardShouldPersistTaps="handled">
        <TextField label="Nome" placeholder={arma ? 'Ex.: Faca' : 'Ex.: Decadência'} value={nome} onChangeText={setNome} maxLength={80} error={erroDe(add.error)} />
        {arma ? [
          campo('dano', 'Dano', 'Ex.: 1d4+2', { erro: erroFormula(v.dano ?? '') }),
          campo('critico', 'Crítico', 'Ex.: 19/x2'),
          campo('alcance', 'Alcance', 'Ex.: Corpo a corpo'),
          campo('tipo', 'Tipo de dano', 'Ex.: Corte'),
        ] : (
          <>
            <View style={{ gap: spacing.xs }}>
              <Rotulo>Círculo</Rotulo>
              <ChipRow value={circulo} onChange={setCirculo} options={CIRCULOS.map((c) => ({ value: c, label: `${c}.º` }))} />
            </View>
            {campo('custo', 'Custo', 'Ex.: 1 PE')}
            {formulas.map((k) => campo(k, `Dados · ${k}`, 'Ex.: 2d8+2', { erro: erroFormula(v[k] ?? '') }))}
            {campo('descricao', 'Descrição', 'O que o ritual faz', { max: 2000 })}
          </>
        )}
      </ScrollView>
      <Button label="Acrescentar" size="m" disabled={!nome.trim() || comErro} loading={add.isPending} onPress={guardar} />
    </Sheet>
  );
}
