import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { fonts, spacing } from '@alethea/tokens';
import { Text, TextField } from '@/components/ui';
import { LIMITES, type Personalizacao } from '@/lib/sistemas/personalizacao';
import type { Sistema } from '@/lib/sistemas';
import { useTheme } from '@/theme';

type Chave = keyof Sistema['guia'];
const LISTAS: { chave: Exclude<Chave, 'resumo'>; titulo: string }[] = [
  { chave: 'comoJogar', titulo: 'Como se joga' },
  { chave: 'mestre', titulo: 'Para o mestre' },
  { chave: 'jogadores', titulo: 'Para os jogadores' },
  { chave: 'sessaoZero', titulo: 'Sessão zero' },
];

const linhasDe = (t: string) => t.split('\n').map((l) => l.trim()).filter(Boolean);

/**
 * O guia do sistema: o resumo e quatro listas, uma frase por linha. O que fica igual ao livro deixa de se guardar
 * (volta a herdar), e "Repor do livro" desfaz só aquele campo.
 */
export function GuiaEditor({ base, rascunho, onChange }: { base: Sistema; rascunho: Personalizacao; onChange: (guia: Personalizacao['guia']) => void }) {
  const guia = rascunho.guia ?? {};
  // O texto vive aqui enquanto se escreve (as linhas vazias do Enter não se perdem); o rascunho recebe as frases.
  const [textos, setTextos] = useState<Record<Chave, string>>(() => ({
    resumo: guia.resumo ?? base.guia.resumo,
    ...Object.fromEntries(LISTAS.map(({ chave }) => [chave, (guia[chave] ?? base.guia[chave]).join('\n')])),
  }) as Record<Chave, string>);

  const mudar = (chave: Chave, t: string) => {
    setTextos((x) => ({ ...x, [chave]: t }));
    const valor = chave === 'resumo' ? t.trim() : linhasDe(t);
    const igual = JSON.stringify(valor) === JSON.stringify(base.guia[chave]);
    const { [chave]: _fora, ...resto } = guia;
    const novo = igual ? resto : { ...resto, [chave]: valor };
    onChange(Object.keys(novo).length ? novo : undefined);
  };
  const repor = (chave: Chave) => mudar(chave, chave === 'resumo' ? base.guia.resumo : base.guia[chave].join('\n'));

  return (
    <View style={{ gap: spacing.l }}>
      <Campo titulo="Resumo do jogo" mudado={guia.resumo !== undefined} onRepor={() => repor('resumo')}
        aviso={textos.resumo.length > LIMITES.resumo ? `Até ${LIMITES.resumo} caracteres.` : undefined}>
        <TextField label="Resumo do jogo" value={textos.resumo} onChangeText={(t) => mudar('resumo', t)} multiline maxLength={LIMITES.resumo}
          style={{ height: 120, paddingTop: spacing.s, textAlignVertical: 'top' }} />
      </Campo>
      {LISTAS.map(({ chave, titulo }) => {
        const frases = linhasDe(textos[chave]);
        const aviso = frases.length > LIMITES.guia ? `Até ${LIMITES.guia} frases.`
          : frases.some((f) => f.length > LIMITES.textoGuia) ? `Cada frase até ${LIMITES.textoGuia} caracteres.` : undefined;
        return (
          <Campo key={chave} titulo={titulo} mudado={guia[chave] !== undefined} onRepor={() => repor(chave)} aviso={aviso}>
            <TextField label={`${titulo} (uma frase por linha)`} value={textos[chave]} onChangeText={(t) => mudar(chave, t)} multiline
              style={{ height: 160, paddingTop: spacing.s, textAlignVertical: 'top' }} />
          </Campo>
        );
      })}
    </View>
  );
}

function Campo({ titulo, mudado, onRepor, aviso, children }: { titulo: string; mudado: boolean; onRepor: () => void; aviso?: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing.xxs, ...(mudado ? { borderLeftWidth: 2, borderLeftColor: colors.borda.marca, paddingLeft: spacing.s } : {}) }}>
      {children}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}>
        <Text variant="corpo/s" tone={aviso ? 'perigo' : 'secundario'}>{aviso ?? (mudado ? 'Da mesa' : 'Do livro')}</Text>
        {mudado ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Repor ${titulo} do livro`} onPress={onRepor} hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}>
            <Text variant="corpo/s" tone="marca" style={{ fontFamily: fonts.textoSemiBold }}>Repor do livro</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
