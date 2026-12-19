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

describe('perícias com treino e outro (Ordem Paranormal)', () => {
  const criadas = [];
  const repo = {
    create: async (data) => { criadas.push(data); return data; },
    findById: async () => ({ id: 'c9', ownerId: 'u1' }),
    pushItem: async (_id, _f, item) => ({ skills: [item] }),
  };
  const svc = createCharacterService({ characters: repo, http });

  it('o bónus é a soma de treino e outro, e treino > 0 marca a perícia como treinada', async () => {
    const [p] = await svc.addItem('c9', 'u1', 'skills', { nome: 'Ocultismo', atributo: 'INT', treino: 5, outro: 2 });
    expect(p).toMatchObject({ bonus: 7, treinada: true, treino: 5, outro: 2 });
  });

  it('sem treino nem outro, o bónus enviado mantém-se', async () => {
    const [p] = await svc.addItem('c9', 'u1', 'skills', { nome: 'Luta', bonus: 3, treinada: false });
    expect(p).toMatchObject({ bonus: 3, treinada: false });
  });

  it('a criação aceita as perícias todas de uma vez', async () => {
    await svc.create('u1', { name: 'Nova', skills: [{ nome: 'Atletismo', treino: 0, outro: 0 }, { nome: 'Luta', treino: 5 }] });
    const ficha = criadas.at(-1);
    expect(ficha.skills).toHaveLength(2);
    expect(ficha.skills[1]).toMatchObject({ bonus: 5, treinada: true, outro: 0 });
  });
});

describe('história privada', () => {
  const ficha = { id: 'h1', name: 'Vex', ownerId: 'u1', campaignId: 'camp1', descricao: 'Pública', historia: 'Segredo' };
  const repo = {
    findById: async () => ficha,
    list: async () => [ficha],
  };
  const svc = createCharacterService({ characters: repo, http });

  it('o dono vê a história', async () => {
    expect((await svc.get('h1', 'u1', 't')).historia).toBe('Segredo');
  });

  it('um membro da campanha vê a descrição mas não a história', async () => {
    const vista = await svc.get('h1', 'u2', 't');
    expect(vista.descricao).toBe('Pública');
    expect(vista).not.toHaveProperty('historia');
  });

  it('a lista da campanha também esconde a história das fichas dos outros', async () => {
    const [vista] = await svc.list('u2', 'camp1', 't');
    expect(vista).not.toHaveProperty('historia');
  });
});

describe('limites das listas da ficha', () => {
  it('uma lista cheia devolve 400 em vez de crescer sem fim', async () => {
    const repo = { findById: async () => ({ id: 'c9', ownerId: 'u1' }), pushItem: async () => null };
    const svc = createCharacterService({ characters: repo, http });
    await expect(svc.addItem('c9', 'u1', 'skills', { nome: 'Luta' })).rejects.toMatchObject({ status: 400 });
  });
});

describe('regravar fichas', () => {
  it('uma perícia antiga sem treino nem outro mantém o bónus', async () => {
    const { normalizarPericia } = await import('../src/services/characterService.js');
    expect(normalizarPericia({ nome: 'Luta', bonus: 5, treinada: true })).toMatchObject({ bonus: 5, treinada: true });
  });

  it('um PATCH com as perícias do GET mantém os ids', async () => {
    let gravado;
    const repo = { findById: async () => ({ id: 'c9', ownerId: 'u1' }), update: async (_id, d) => { gravado = d; return d; } };
    const svc = createCharacterService({ characters: repo, http });
    await svc.update('c9', 'u1', { skills: [{ id: 'aaaaaaaaaaaaaaaaaaaaaaaa', nome: 'Luta', bonus: 5 }] }, 't');
    expect(gravado.skills[0]).toMatchObject({ _id: 'aaaaaaaaaaaaaaaaaaaaaaaa', nome: 'Luta' });
    expect(gravado.skills[0]).not.toHaveProperty('id');
    await svc.update('c9', 'u1', { skills: [{ _id: 'bbbbbbbbbbbbbbbbbbbbbbbb', nome: 'Luta' }] }, 't');
    expect(gravado.skills[0]._id).toBe('bbbbbbbbbbbbbbbbbbbbbbbb');
  });
});

describe('eventos das campanhas', () => {
  it('campanha eliminada: as fichas dela ficam soltas (continuam do dono)', async () => {
    const chamadas = [];
    const svc = createCharacterService({ characters: { ...characters, soltarDaCampanha: async (...a) => { chamadas.push(a); } }, http });
    await svc.onCampaignDeleted('camp1');
    expect(chamadas).toEqual([['camp1', undefined]]);
  });
  it('jogador removido: só as fichas dele nessa campanha ficam soltas', async () => {
    const chamadas = [];
    const svc = createCharacterService({ characters: { ...characters, soltarDaCampanha: async (...a) => { chamadas.push(a); } }, http });
    await svc.onMemberRemoved('camp1', 'u1');
    expect(chamadas).toEqual([['camp1', 'u1']]);
  });
});
