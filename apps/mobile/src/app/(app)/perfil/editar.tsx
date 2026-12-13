import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { spacing } from '@alethea/tokens';
import { ArcCard } from '@/components/ArcCard';
import { EscolherArte } from '@/components/EscolherArte';
import { Button, Header, Rotulo, Screen, Segmented, Text, TextField } from '@/components/ui';
import { erroDe } from '@/lib/api';
import { useGuardarPerfil, useProfile } from '@/lib/queries';
import type { Preferences, Profile } from '@/lib/types';

type Papel = NonNullable<Preferences['papelMesa']>;

/** P2 · Editar perfil: retrato, nome a mostrar, bio e papel na mesa. O username não muda. */
export default function EditarPerfil() {
  const perfil = useProfile();
  // O formulário só abre com o perfil carregado, para começar com os valores atuais.
  return perfil.data ? <Formulario p={perfil.data} /> : (
    <Screen largura="texto"><Header title="Editar perfil" back align="centro" /></Screen>
  );
}

function Formulario({ p }: { p: Profile }) {
  const guardar = useGuardarPerfil();
  const [nome, setNome] = useState(p.displayName ?? '');
  const [bio, setBio] = useState(p.preferences?.bio ?? '');
  const [papel, setPapel] = useState<Papel>(p.preferences?.papelMesa ?? 'jogador');
  const [avatar, setAvatar] = useState<string | null>(p.preferences?.avatar ?? null);
  const [escolher, setEscolher] = useState(false);

  const submeter = () => guardar.mutate(
    { displayName: nome.trim() || undefined, preferences: { bio: bio.trim(), papelMesa: papel, avatar } },
    { onSuccess: () => (router.canGoBack() ? router.back() : router.replace('/perfil')) },
  );

  return (
    <Screen largura="texto">
      <Header title="Editar perfil" back align="centro" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.m, paddingBottom: spacing.xl }}>
        <View style={{ alignItems: 'center', gap: spacing.xs }}>
          <ArcCard star showName={false} title={nome || p.username} imageUrl={avatar} width={110} onPress={() => setEscolher(true)} />
          <Button label="Mudar foto" variant="suave" size="m" onPress={() => setEscolher(true)} />
        </View>
        <TextField label="Nome a mostrar" placeholder={p.username} value={nome} onChangeText={setNome} maxLength={64} />
        <View style={{ gap: spacing.xxs }}>
          <Rotulo>Nome de utilizador</Rotulo>
          <Text variant="corpo/m" tone="secundario">@{p.username}</Text>
        </View>
        <TextField label="Sobre ti" placeholder="Ex.: Mestre às sextas, jogador ao domingo." value={bio} onChangeText={setBio} maxLength={280}
          multiline textAlignVertical="top" style={{ minHeight: 90, height: undefined, paddingTop: spacing.s, paddingBottom: spacing.s }} />
        <View style={{ gap: spacing.xs }}>
          <Rotulo>Na mesa sou</Rotulo>
          <Segmented variant="contido" label="Na mesa sou" value={papel} onChange={setPapel}
            options={[{ value: 'jogador', label: 'Jogador' }, { value: 'mestre', label: 'Mestre' }, { value: 'ambos', label: 'Os dois' }]} />
        </View>
        {guardar.error ? <Text variant="corpo/s" tone="perigo">{erroDe(guardar.error)}</Text> : null}
        <Button label="Guardar alterações" size="m" loading={guardar.isPending} onPress={submeter} />
      </ScrollView>
      <EscolherArte tipo="retratos" visible={escolher} valor={avatar} onEscolher={setAvatar} onClose={() => setEscolher(false)} />
    </Screen>
  );
}
