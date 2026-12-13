// Gerado por scripts/gerar-arte.mjs a partir de assets/arte/manifesto.json. Não editar à mão.
/* eslint-disable @typescript-eslint/no-require-imports */
import type { ImageSourcePropType } from 'react-native';
import type { TipoArte } from './arte';

export type ItemArte = { id: string; descricao: string; fonte: ImageSourcePropType };

export const CATALOGO: Record<TipoArte, ItemArte[]> = {
  retratos: [
    { id: "chiaki", descricao: "Chiaki, jovem de cabelo castanho apanhado e casaco vermelho, pintura em busto (personagem de exemplo do Figma, campanha Chaos RPG).", fonte: require("../../assets/arte/retratos/chiaki.webp") },
    { id: "ocultista", descricao: "Ocultista de capuz pontiagudo com uma vela acesa e olhos dourados na sombra.", fonte: require("../../assets/arte/retratos/ocultista.webp") },
    { id: "cavaleiro-veterano", descricao: "Cavaleiro idoso, calvo e de barba comprida, com ombreiras, cicatriz e espada às costas.", fonte: require("../../assets/arte/retratos/cavaleiro-veterano.webp") },
    { id: "pirata", descricao: "Pirata de chapéu de aba larga com pluma, cabelo comprido e brinco de argola dourado.", fonte: require("../../assets/arte/retratos/pirata.webp") },
    { id: "investigador", descricao: "Investigador de meia-idade com fedora e gabardina de gola levantada, cigarro aceso (horror, Ordem Paranormal).", fonte: require("../../assets/arte/retratos/investigador.webp") },
    { id: "druida-ancia", descricao: "Druida anciã com coroa de hastes de veado, cabelo comprido solto e colar de contas.", fonte: require("../../assets/arte/retratos/druida-ancia.webp") },
    { id: "ladino-jovem", descricao: "Ladino jovem, de capuz curto e máscara, com um punhal levantado.", fonte: require("../../assets/arte/retratos/ladino-jovem.webp") },
    { id: "mercenaria-do-deserto", descricao: "Mercenária do deserto com turbante de fita dourada, lenço ao vento e cimitarra às costas.", fonte: require("../../assets/arte/retratos/mercenaria-do-deserto.webp") },
  ],
  capas: [
    { id: "chaos-rpg", descricao: "Bruxa e encapuzado em silhueta diante de uma lua grená, sobre colinas em camadas (capa da campanha Chaos RPG no Figma).", fonte: require("../../assets/arte/capas/chaos-rpg.webp") },
    { id: "floresta-sombria", descricao: "Caçadora de arco numa clareira entre pinheiros, com a lua e uma estrela dourada (fantasia).", fonte: require("../../assets/arte/capas/floresta-sombria.webp") },
    { id: "farol-maldito", descricao: "Farol num rochedo com o facho aceso e um navio de velas rasgadas no mar (piratas, costa).", fonte: require("../../assets/arte/capas/farol-maldito.webp") },
    { id: "mansao-assombrada", descricao: "Casa de torre com janelas acesas, árvore morta e corvos (horror, paranormal).", fonte: require("../../assets/arte/capas/mansao-assombrada.webp") },
    { id: "cidade-da-chuva", descricao: "Telhados, catedral e uma figura de capa com lanterna debaixo de chuva (cidade).", fonte: require("../../assets/arte/capas/cidade-da-chuva.webp") },
    { id: "dunas-de-sal", descricao: "Caravana com camelo entre dunas e colunas em ruína (deserto).", fonte: require("../../assets/arte/capas/dunas-de-sal.webp") },
    { id: "picos-gelados", descricao: "Viajante encapuzado com cajado num rochedo diante de montanhas com neve (gelo).", fonte: require("../../assets/arte/capas/picos-gelados.webp") },
  ],
  ilustracoes: [
    { id: "onboarding-bem-vindo", descricao: "Ilustração da página 1 do onboarding: bruxa e encapuzado diante da lua, em retrato, para o arco grande (337 x 464).", fonte: require("../../assets/arte/ilustracoes/onboarding-bem-vindo.webp") },
    { id: "silhuetas-bruxa-e-encapuzado", descricao: "As duas silhuetas sozinhas com transparência, usadas no cabeçalho do assistente de criação (Atributos, Origens).", fonte: require("../../assets/arte/ilustracoes/silhuetas-bruxa-e-encapuzado.webp") },
  ],
};
