/** Sistemas de jogo sugeridos na criação de campanhas e personagens (relatório de CMU, secção 1.2). */
export const SISTEMAS = [
  { nome: 'D&D 5e', descricao: 'Fantasia · sistema popular' },
  { nome: 'Ordem Paranormal', descricao: 'Investigação · paranormal' },
  { nome: 'Pathfinder 2e', descricao: 'Fantasia · regras avançadas' },
  { nome: 'Call of Cthulhu 7e', descricao: 'Investigação · horror' },
  { nome: 'Vampiro: A Máscara 5e', descricao: 'Horror pessoal · intriga' },
  { nome: 'Tormenta20', descricao: 'Fantasia · aventura' },
  { nome: 'Sistema próprio', descricao: 'Personaliza as regras da tua mesa' },
] as const;

export const ESTADO_CAMPANHA = { ativa: 'Ativa', pausada: 'Pausa', terminada: 'Terminada' } as const;
export const PAPEL = { mestre: 'Mestre', jogador: 'Jogador' } as const;
