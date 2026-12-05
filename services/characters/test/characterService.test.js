import { describe, expect, it } from 'vitest';
import { createCharacterService } from '../src/services/characterService.js';

const fichas = {
  c1: { id: 'c1', name: 'Chiaki', ownerId: 'u1', campaignId: 'camp1' },
  c2: { id: 'c2', name: 'Solta', ownerId: 'u1' },
};
const characters = {
  findById: async (id) => fichas[id] ?? null,
  list: async (filter) => Object.values(fichas).filter((c) => (filter.campaignId ? c.campaignId === filter.campaignId : c.ownerId === filter.ownerId)),
};
// Campanhas: só o u2 é membro da camp1.
const http = async (url) => ({ status: url.endsWith('/camp1/members/u2') ? 200 : 403, body: null });
const s = createCharacterService({ characters, http });

describe('permissões de leitura das fichas', () => {
  it('o dono vê sempre a ficha', async () => {
    expect((await s.get('c2', 'u1', 't')).name).toBe('Solta');
  });

  it('um membro da campanha vê a ficha de outro jogador', async () => {
    expect((await s.get('c1', 'u2', 't')).name).toBe('Chiaki');
  });

  it('quem não é membro da campanha recebe 403', async () => {
    await expect(s.get('c1', 'u3', 't')).rejects.toMatchObject({ status: 403 });
  });

  it('ninguém vê uma ficha sem campanha que não é sua', async () => {
    await expect(s.get('c2', 'u2', 't')).rejects.toMatchObject({ status: 403 });
  });

  it('listar por campanha exige ser membro', async () => {
    expect(await s.list('u2', 'camp1', 't')).toHaveLength(1);
    await expect(s.list('u3', 'camp1', 't')).rejects.toMatchObject({ status: 403 });
  });
});
