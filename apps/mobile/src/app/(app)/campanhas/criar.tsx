import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { fonts, radius, spacing } from '@alethea/tokens';
import { Button, Header, ListRow, Rotulo, Screen, Text, TextField } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { useApiMutation } from '@/lib/queries';
import { SISTEMAS } from '@/lib/sistemas';
import type { Campaign, HouseRule } from '@/lib/types';
import { useTheme } from '@/theme';

const REGRAS_SUGERIDAS: (HouseRule & { ajuda: string })[] = [
  { texto: 'Crítico com dano máximo', ajuda: 'Aplicar dano máximo em acertos críticos', ativa: true },
  { texto: 'Poção como ação bónus', ajuda: 'Usar poções sem gastar a ação principal', ativa: true },
  { texto: 'Rolagens do mestre escondidas', ajuda: 'Ocultar resultados aos jogadores', ativa: false },
];

function Radio({ selected }: { selected: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, borderColor: colors.borda.marca, backgroundColor: selected ? colors.superficie.marca : 'transparent' }} />
  );
}

/** C2 e C3 · Criar campanha: passo 1 escolhe o sistema, passo 2 os detalhes e as regras da casa. O passo 3 são os convites. */
export default function CriarCampanha() {
  const { colors } = useTheme();
  const [passo, setPasso] = useState<1 | 2>(1);
  const [procura, setProcura] = useState('');
  const [sistema, setSistema] = useState<string>(SISTEMAS[0].nome);
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [regras, setRegras] = useState<(HouseRule & { ajuda?: string })[]>(REGRAS_SUGERIDAS);
  const [novaRegra, setNovaRegra] = useState('');

  const criar = useApiMutation(
    (body: { name: string; system: string; description?: string; houseRules: HouseRule[] }) => api<Campaign>('/campaigns', { method: 'POST', json: body }),
    [['campaigns']],
  );

  const filtrados = useMemo(() => {
    const q = procura.trim().toLowerCase();
    const lista = q ? SISTEMAS.filter((s) => s.nome.toLowerCase().includes(q)) : SISTEMAS;
    const proprio = q && !SISTEMAS.some((s) => s.nome.toLowerCase() === q) ? [{ nome: procura.trim(), descricao: 'Usar este nome' }] : [];
    return [...lista, ...proprio];
  }, [procura]);

  const avancar = () => {
    if (passo === 1) return setPasso(2);
    criar.mutate(
      { name: nome.trim(), system: sistema, description: descricao.trim() || undefined, houseRules: regras.map(({ texto, ativa }) => ({ texto, ativa })) },
      { onSuccess: (c) => router.replace({ pathname: '/campanhas/[id]', params: { id: c.id, novo: '1' } }) },
    );
  };

  const erroNome = criar.error instanceof ApiError ? criar.error.message : undefined;

  return (
    <Screen>
      <Header title="Criar campanha" back />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.m, paddingBottom: spacing.xl }}>
        <Rotulo>{passo === 1 ? 'Passo 1 de 3 · Sistema' : 'Passo 2 de 3 · Detalhes'}</Rotulo>

        {passo === 1 ? (
          <>
            <TextField label="Procurar sistema" placeholder="Nome do sistema de RPG" value={procura} onChangeText={setProcura} autoCorrect={false} />
            <View>
              <Rotulo>{procura ? 'Resultados' : 'Sistemas'}</Rotulo>
              <View accessibilityRole="radiogroup">
                {filtrados.map((s) => (
                  <ListRow key={s.nome} title={s.nome} subtitle={s.descricao} onPress={() => setSistema(s.nome)} right={<Radio selected={sistema === s.nome} />} />
                ))}
              </View>
            </View>
          </>
        ) : (
          <>
            <TextField label="Nome da campanha" placeholder="Como se chama a tua aventura?" value={nome} onChangeText={setNome} maxLength={80} error={erroNome} />
            <TextField label="Descrição (opcional)" placeholder="Conta brevemente o que espera os jogadores." value={descricao} onChangeText={setDescricao}
              multiline textAlignVertical="top" style={{ height: 100, paddingTop: spacing.s }} maxLength={2000} />
            <View>
              <Rotulo>Regras da casa</Rotulo>
              {regras.map((r, i) => (
                <ListRow key={`${r.texto}-${i}`} title={r.texto} subtitle={r.ajuda} meta={r.ativa ? 'Ligado' : 'Desligado'}
                  onPress={() => setRegras((rs) => rs.map((x, j) => (j === i ? { ...x, ativa: !x.ativa } : x)))} />
              ))}
            </View>
            <TextField label="Nova regra da casa" placeholder="Escreve a tua regra aqui…" value={novaRegra} onChangeText={setNovaRegra} maxLength={120} />
            <Pressable accessibilityRole="button" disabled={!novaRegra.trim()}
              onPress={() => { setRegras((rs) => [...rs, { texto: novaRegra.trim(), ativa: true }]); setNovaRegra(''); }}
              style={({ pressed }) => ({ height: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borda.marca, alignItems: 'center', justifyContent: 'center', opacity: !novaRegra.trim() ? 0.5 : pressed ? 0.7 : 1 })}>
              <Text variant="corpo/m" tone="marca" style={{ fontFamily: fonts.textoSemiBold }}>+ Adicionar regra</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
      <View style={{ paddingBottom: spacing.m }}>
        <Button label="Continuar" size="m" disabled={passo === 2 && nome.trim().length < 2} loading={criar.isPending} onPress={avancar} />
      </View>
    </Screen>
  );
}
