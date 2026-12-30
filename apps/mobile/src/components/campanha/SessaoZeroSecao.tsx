import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { spacing } from '@alethea/tokens';
import { Button, ChipRow, Sheet, Text, TextField } from '@/components/ui';
import { erroDe } from '@/lib/api';
import { itensSessaoZero, progressoSessaoZero, type CampoSessaoZero, type ItemSessaoZero } from '@/lib/campanha';
import { useEditarCampanha } from '@/lib/queries';
import type { Sistema } from '@/lib/sistemas';
import type { CampaignDetail, SessaoZero } from '@/lib/types';
import { useTheme } from '@/theme';
import { Secao, Visto } from './Secao';
import { estado } from '@/lib/estadoAcessivel';

const FREQUENCIAS = ['Semanal', 'Quinzenal', 'Mensal'];
const AJUDA: Record<CampoSessaoZero, string> = {
  tom: 'Ex.: heroico, com momentos sombrios.',
  limites: 'O que fica fora da mesa (linhas) e o que acontece fora de cena (véus).',
  frequencia: 'Ex.: sextas, 21h, de quinze em quinze dias.',
};

/** Checklist da sessão zero. O mestre marca e escreve; os jogadores só leem. */
export function SessaoZeroSecao({ campanha, sistema, mestre, onLayout }: { campanha: CampaignDetail; sistema: Sistema; mestre: boolean; onLayout?: (y: number) => void }) {
  const { colors } = useTheme();
  const itens = itensSessaoZero(sistema);
  const guardado = campanha.sessaoZero ?? {};
  const [sz, setSz] = useState<SessaoZero>(guardado);
  const [editar, setEditar] = useState<ItemSessaoZero | null>(null);
  const editarCampanha = useEditarCampanha(campanha.id);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  // O que falta enviar, o último estado conhecido do servidor e o mutate mais recente (para o cleanup).
  const pendente = useRef<SessaoZero | null>(null);
  const doServidor = useRef<SessaoZero>(guardado);
  const enviarRef = useRef<(v: SessaoZero) => void>(() => {});
  const [aEspera, setAEspera] = useState(false);

  // Quando o servidor devolve outra versão (outro aparelho, ou depois de guardar), segue-a,
  // a não ser que haja uma alteração local ainda por enviar.
  const chaveServidor = JSON.stringify(guardado);
  const [ultimaDoServidor, setUltimaDoServidor] = useState(chaveServidor);
  if (ultimaDoServidor !== chaveServidor) {
    setUltimaDoServidor(chaveServidor);
    if (!aEspera) setSz(guardado);
  }
  useEffect(() => { doServidor.current = JSON.parse(chaveServidor) as SessaoZero; }, [chaveServidor]);
  useEffect(() => {
    enviarRef.current = (v) => editarCampanha.mutate({ sessaoZero: v }, {
      onError: () => setSz(doServidor.current),
      onSettled: () => setAEspera(false),
    });
  });
  // Ao sair do ecrã (ou mudar de aba) antes dos 600 ms, envia já o que estava à espera.
  useEffect(() => () => {
    if (temporizador.current) clearTimeout(temporizador.current);
    if (pendente.current) enviarRef.current(pendente.current);
  }, []);

  const guardar = (novo: SessaoZero, imediato = false) => {
    setSz(novo);
    setAEspera(true);
    pendente.current = novo;
    if (temporizador.current) clearTimeout(temporizador.current);
    const enviar = () => { pendente.current = null; enviarRef.current(novo); };
    if (imediato) enviar(); else temporizador.current = setTimeout(enviar, 600);
  };

  const feitos = new Set(sz.feitos ?? []);
  const alternar = (id: string) => {
    const lista = feitos.has(id) ? [...feitos].filter((f) => f !== id) : [...feitos, id];
    guardar({ ...sz, feitos: lista });
  };
  const { feitos: n, total } = progressoSessaoZero(itens, sz);

  return (
    <Secao titulo="Sessão zero" contagem={`${n} de ${total}`} onLayout={onLayout}>
      {!mestre ? <Text variant="corpo/s" tone="secundario">O mestre marca o que ficou combinado.</Text> : null}
      {itens.map((item) => {
        const marcado = feitos.has(item.id);
        const valor = item.campo ? sz[item.campo] : undefined;
        return (
          <Pressable key={item.id} disabled={!mestre} onPress={() => (item.campo ? setEditar(item) : alternar(item.id))}
            accessibilityRole={mestre ? (item.campo ? 'button' : 'checkbox') : 'text'}
            {...estado(item.campo ? undefined : { checked: marcado })}
            accessibilityLabel={`${item.titulo}${valor ? `: ${valor}` : ''}${marcado ? ', combinado' : ', por combinar'}`}
            accessibilityHint={mestre && item.campo ? 'Abre para escrever o que ficou combinado' : undefined}
            style={({ pressed }) => ({ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.s, paddingVertical: spacing.xs,
              paddingHorizontal: spacing.xxs, borderBottomWidth: 1, borderBottomColor: colors.borda.subtil, opacity: pressed ? 0.7 : 1 })}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="corpo/m" tone={marcado ? 'secundario' : 'principal'}>{item.titulo}</Text>
              {valor ? <Text variant="corpo/s" tone="secundario" numberOfLines={2}>{valor}</Text> : null}
            </View>
            <Visto marcado={marcado} />
          </Pressable>
        );
      })}
      {editarCampanha.isError ? <Text variant="corpo/s" tone="perigo">{erroDe(editarCampanha.error)}</Text> : null}
      {editar?.campo ? (
        <EditarCampo item={editar} campo={editar.campo} valor={sz[editar.campo] ?? ''} onClose={() => setEditar(null)}
          onGuardar={(texto) => {
            const lista = new Set(feitos);
            if (texto.trim()) lista.add(editar.id); else lista.delete(editar.id);
            guardar({ ...sz, [editar.campo!]: texto.trim(), feitos: [...lista] }, true);
            setEditar(null);
          }} />
      ) : null}
    </Secao>
  );
}

function EditarCampo({ item, campo, valor, onClose, onGuardar }: { item: ItemSessaoZero; campo: CampoSessaoZero; valor: string; onClose: () => void; onGuardar: (t: string) => void }) {
  const [texto, setTexto] = useState(valor);
  const max = campo === 'limites' ? 1000 : campo === 'frequencia' ? 120 : 500;
  return (
    <Sheet visible title={item.titulo} onClose={onClose}>
      <View style={{ gap: spacing.s }}>
        {campo === 'frequencia' ? (
          <ChipRow options={FREQUENCIAS.map((f) => ({ value: f, label: f }))} value={texto} onChange={setTexto} />
        ) : null}
        <TextField label={AJUDA[campo]} value={texto} onChangeText={setTexto} maxLength={max} multiline={campo !== 'frequencia'}
          style={campo !== 'frequencia' ? { minHeight: 96, textAlignVertical: 'top' } : undefined} />
        <Button label="Guardar" size="m" onPress={() => onGuardar(texto)} />
      </View>
    </Sheet>
  );
}
