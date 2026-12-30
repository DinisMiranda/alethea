import { useMemo, useState } from 'react';
import { CampanhaArco } from '@/components/CampanhaArco';
import { EscolherArte } from '@/components/EscolherArte';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { fonts, radius, spacing } from '@alethea/tokens';
import { Button, Header, Interruptor, ListRow, Radio, Rotulo, Screen, Text, TextField } from '@/components/ui';
import { api, erroDe } from '@/lib/api';
import { useApiMutation, useProfile } from '@/lib/queries';
import { catalogoDe, ordenarSistemas, sistemaDe } from '@/lib/sistemas';
import type { Campaign, HouseRule } from '@/lib/types';
import { useTheme } from '@/theme';

const REGRAS_SUGERIDAS: (HouseRule & { ajuda: string })[] = [
  { texto: 'Crítico com dano máximo', ajuda: 'Aplicar dano máximo em acertos críticos', ativa: true },
  { texto: 'Poção como ação bónus', ajuda: 'Usar poções sem gastar a ação principal', ativa: true },
  { texto: 'Rolagens do mestre escondidas', ajuda: 'Ocultar resultados aos jogadores', ativa: false },
];

/** C2 e C3 · Criar campanha: passo 1 escolhe o sistema, passo 2 os detalhes e as regras da casa. O passo 3 são os convites. */
export default function CriarCampanha() {
  const { colors } = useTheme();
  const [passo, setPasso] = useState<1 | 2>(1);
  const [procura, setProcura] = useState('');
  // Os sistemas que a pessoa joga vêm primeiro, e o primeiro já escolhido.
  const preferidos = useProfile().data?.preferences?.sistemas;
  const sistemas = useMemo(() => ordenarSistemas(preferidos), [preferidos]);
  const [escolhido, setSistema] = useState<string | null>(null);
  const sistema = escolhido ?? sistemas[0].nome;
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [regras, setRegras] = useState<(HouseRule & { ajuda?: string })[]>(REGRAS_SUGERIDAS);
  const [novaRegra, setNovaRegra] = useState('');
  const [capa, setCapa] = useState<string | null>(null);
  const [escolher, setEscolher] = useState(false);
  const [personalizar, setPersonalizar] = useState(false);
  const base = catalogoDe(sistemaDe(sistema));
  const temCatalogo = base.atributos.length > 0 || base.pericias.length > 0;

  const criar = useApiMutation(
    (body: { name: string; system: string; description?: string; coverUrl?: string; houseRules: HouseRule[] }) => api<Campaign>('/campaigns', { method: 'POST', json: body }),
    [['campaigns']],
  );

  const filtrados = useMemo(() => {
    const q = procura.trim().toLowerCase();
    const lista = q ? sistemas.filter((s) => s.nome.toLowerCase().includes(q)) : sistemas;
    const proprio = q && !sistemas.some((s) => s.nome.toLowerCase() === q) ? [{ nome: procura.trim(), descricao: 'Usar este nome' }] : [];
    return [...lista, ...proprio];
  }, [procura, sistemas]);

  const avancar = () => {
    if (passo === 1) return setPasso(2);
    criar.mutate(
      { name: nome.trim(), system: sistema, description: descricao.trim() || undefined, coverUrl: capa ?? undefined, houseRules: regras.map(({ texto, ativa }) => ({ texto, ativa })) },
      {
        // Com "Personalizar" ligado, o mestre vai ao editor antes dos convites; o editor segue depois para a campanha.
        onSuccess: (c) => router.replace(personalizar && temCatalogo
          ? { pathname: '/campanhas/personalizar', params: { id: c.id, criacao: '1' } }
          : { pathname: '/campanhas/[id]', params: { id: c.id, novo: '1' } }),
      },
    );
  };

  const erroNome = erroDe(criar.error);

  return (
    <Screen>
      <Header title="Criar campanha" back onVoltar={passo === 2 ? () => setPasso(1) : undefined} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.m, paddingBottom: spacing.xl }}>
        <Rotulo>{passo === 1 ? 'Passo 1 de 3 · Sistema' : 'Passo 2 de 3 · Detalhes'}</Rotulo>

        {passo === 1 ? (
          <>
            <TextField label="Procurar sistema" placeholder="Nome do sistema de RPG" value={procura} onChangeText={setProcura} autoCorrect={false} />
            <View>
              <Rotulo>{procura ? 'Resultados' : 'Sistemas'}</Rotulo>
              <View accessibilityRole="radiogroup">
                {filtrados.map((s) => (
                  <ListRow key={s.nome} title={s.nome} subtitle={s.descricao} onPress={() => setSistema(s.nome)}
                    accessibilityRole="radio" accessibilityState={{ checked: sistema === s.nome }} right={<Radio selected={sistema === s.nome} />} />
                ))}
              </View>
            </View>
          </>
        ) : (
          <>
            <TextField label="Nome da campanha" placeholder="Como se chama a tua aventura?" value={nome} onChangeText={setNome} maxLength={80} error={erroNome} />
            <View style={{ alignItems: 'center', gap: spacing.xs }}>
              <CampanhaArco nome={nome || 'A tua campanha'} capaUrl={capa} largura={220} onPress={() => setEscolher(true)} />
              <Button label={capa ? 'Mudar capa' : 'Escolher capa'} variant="suave" size="m" onPress={() => setEscolher(true)} />
            </View>
            <TextField label="Descrição (opcional)" placeholder="Conta brevemente o que espera os jogadores." value={descricao} onChangeText={setDescricao}
              multiline textAlignVertical="top" style={{ height: 100, paddingTop: spacing.s }} maxLength={2000} />
            <View>
              <Rotulo>Regras da casa</Rotulo>
              {regras.map((r, i) => (
                <ListRow key={`${r.texto}-${i}`} title={r.texto} subtitle={r.ajuda} accessibilityRole="switch" accessibilityState={{ checked: r.ativa }}
                  right={<Interruptor value={r.ativa} label={r.texto} decorativo />}
                  onPress={() => setRegras((rs) => rs.map((x, j) => (j === i ? { ...x, ativa: !x.ativa } : x)))} />
              ))}
            </View>
            <TextField label="Nova regra da casa" placeholder="Escreve a tua regra aqui…" value={novaRegra} onChangeText={setNovaRegra} maxLength={120} />
            <Pressable accessibilityRole="button" disabled={!novaRegra.trim()}
              onPress={() => { setRegras((rs) => [...rs, { texto: novaRegra.trim(), ativa: true }]); setNovaRegra(''); }}
              style={({ pressed }) => ({ height: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borda.marca, alignItems: 'center', justifyContent: 'center', opacity: !novaRegra.trim() ? 0.5 : pressed ? 0.7 : 1 })}>
              <Text variant="corpo/m" tone="marca" style={{ fontFamily: fonts.textoSemiBold }}>+ Adicionar regra</Text>
            </Pressable>
            {temCatalogo ? (
              <View>
                <Rotulo>Conteúdo do sistema</Rotulo>
                <ListRow title="Personalizar o conteúdo do sistema" subtitle="Mudar perícias, origens, recursos e guia antes de convidar."
                  accessibilityRole="switch" accessibilityState={{ checked: personalizar }} onPress={() => setPersonalizar((v) => !v)}
                  right={<Interruptor value={personalizar} label="Personalizar o conteúdo do sistema" decorativo />} />
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
      <View style={{ paddingBottom: spacing.m }}>
        <Button label={passo === 1 ? `Continuar com ${sistema}` : 'Criar campanha'} size="m" disabled={passo === 2 && nome.trim().length < 2} loading={criar.isPending} onPress={avancar} />
      </View>
      <EscolherArte tipo="capas" visible={escolher} valor={capa} onEscolher={setCapa} onClose={() => setEscolher(false)} />
    </Screen>
  );
}
