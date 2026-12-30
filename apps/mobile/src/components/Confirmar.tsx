import type { LucideIcon } from 'lucide-react-native';
import { Button, Sheet, Text } from './ui';

/** Confirmação de uma ação sem volta (apagar, sair): diz o que se perde e deixa cancelar. */
export function Confirmar({ Icon, titulo, texto, acao, aCorrer, erro, onConfirmar, onClose }: {
  Icon: LucideIcon; titulo: string; texto: string; acao: string; aCorrer?: boolean; erro?: string; onConfirmar: () => void; onClose: () => void;
}) {
  return (
    <Sheet visible posicao="fundo" Icon={Icon} title={titulo} texto={texto} onClose={onClose}>
      {erro ? <Text variant="corpo/s" tone="perigo" align="center">{erro}</Text> : null}
      <Button label={acao} variant="perigo" size="m" loading={aCorrer} onPress={onConfirmar} />
      <Button label="Cancelar" variant="suave" size="m" onPress={onClose} />
    </Sheet>
  );
}
