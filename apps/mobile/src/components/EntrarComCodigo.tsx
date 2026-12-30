import { useState } from 'react';
import { router } from 'expo-router';
import { spacing } from '@alethea/tokens';
import { View } from 'react-native';
import { api, erroDe } from '@/lib/api';
import { useApiMutation } from '@/lib/queries';
import type { Campaign } from '@/lib/types';
import { Button, Sheet, Text, TextField } from './ui';

/** C1 · Modal · Entrar com código: o jogador escreve os 6 caracteres que o mestre partilhou. */
export function EntrarComCodigo({ visible, codigo = '', onClose }: { visible: boolean; /** Já escrito, vindo do link ou do aviso do convite. */ codigo?: string; onClose: () => void }) {
  const [code, setCode] = useState(codigo);
  const [ultimo, setUltimo] = useState(codigo);
  if (codigo !== ultimo) { setUltimo(codigo); if (codigo) setCode(codigo); }
  const join = useApiMutation((c: string) => api<Campaign>('/campaigns/join', { method: 'POST', json: { code: c } }), [['campaigns']]);
  const limpo = code.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

  const fechar = () => { setCode(''); join.reset(); onClose(); };
  const entrar = () => join.mutate(limpo, {
    onSuccess: (c) => { fechar(); router.push(`/campanhas/${c.id}`); },
  });

  const erro = erroDe(join.error, { 404: 'Não encontrámos nenhuma campanha com esse código.', 409: 'Já fazes parte desta campanha.' });

  return (
    <Sheet visible={visible} title="Entrar numa campanha" onClose={fechar}>
      <Text variant="corpo/m" tone="secundario" align="center">Introduz o código que recebeste do mestre para te juntares à aventura.</Text>
      <View style={{ gap: spacing.xxs }}>
        <TextField label="Código de convite" placeholder="Ex.: D7V-42Q" autoCapitalize="characters" autoCorrect={false} maxLength={7}
          value={code} onChangeText={setCode} error={erro} onSubmitEditing={() => limpo.length === 6 && entrar()} />
        {!erro ? <Text variant="corpo/xs" tone="secundario">Podes encontrar o código na mensagem de convite.</Text> : null}
      </View>
      <Button label="Entrar na campanha" size="m" disabled={limpo.length !== 6} loading={join.isPending} onPress={entrar} />
      <Button label="Cancelar" variant="contorno" size="m" onPress={fechar} />
    </Sheet>
  );
}
