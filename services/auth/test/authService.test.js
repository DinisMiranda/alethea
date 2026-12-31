import { describe, expect, it, vi } from 'vitest';
import { createAuthService } from '../src/services/authService.js';

function memoryUsers() {
  const rows = [];
  return {
    rows,
    existsByEmailOrUsername: async (email, username) => rows.filter((r) => r.email === email || r.username === username),
    create: async ({ username, email, passwordHash }) => {
      const u = { id: `u${rows.length + 1}`, username, email, passwordHash };
      rows.push(u);
      return { id: u.id, username, email };
    },
    findByEmailWithHash: async (email) => rows.find((r) => r.email === email) ?? null,
    findById: async (id) => rows.find((r) => r.id === id) ?? null,
    passwordHash: async (id) => rows.find((r) => r.id === id)?.passwordHash ?? null,
    changePassword: async (id, atual, novo) => { const r = rows.find((x) => x.id === id && x.passwordHash === atual); if (r) r.passwordHash = novo; return !!r; },
    remove: async (id) => rows.splice(rows.findIndex((r) => r.id === id), 1).length > 0,
  };
}

const setup = () => {
  const events = { publish: vi.fn() };
  const service = createAuthService({ users: memoryUsers(), sign: (u) => `token-${u.id}`, events });
  return { service, events };
};

describe('authService', () => {
  it('regista, devolve token e publica utilizador.registado', async () => {
    const { service, events } = setup();
    const res = await service.register({ username: 'tiago', email: 't@x.pt', password: 'segredo123' });
    expect(res.accessToken).toBe('token-u1');
    expect(events.publish).toHaveBeenCalledWith('utilizador.registado', { userId: 'u1', username: 'tiago' });
  });

  it('recusa email repetido com 409', async () => {
    const { service } = setup();
    await service.register({ username: 'tiago', email: 't@x.pt', password: 'segredo123' });
    await expect(service.register({ username: 'outro', email: 't@x.pt', password: 'segredo123' })).rejects.toMatchObject({ status: 409 });
  });

  it('faz login com a palavra-passe certa e recusa a errada', async () => {
    const { service } = setup();
    await service.register({ username: 'rita', email: 'r@x.pt', password: 'segredo123' });
    const ok = await service.login({ email: 'r@x.pt', password: 'segredo123' });
    expect(ok.user).not.toHaveProperty('passwordHash');
    await expect(service.login({ email: 'r@x.pt', password: 'errada' })).rejects.toMatchObject({ status: 401 });
  });

  it('muda a palavra-passe só com a atual certa', async () => {
    const { service } = setup();
    const { user } = await service.register({ username: 'rita', email: 'r@x.pt', password: 'segredo123' });
    await expect(service.changePassword(user.id, { atual: 'errada', nova: 'outra-boa-1' })).rejects.toMatchObject({ status: 403 });
    await service.changePassword(user.id, { atual: 'segredo123', nova: 'outra-boa-1' });
    await expect(service.login({ email: 'r@x.pt', password: 'segredo123' })).rejects.toMatchObject({ status: 401 });
    await expect(service.login({ email: 'r@x.pt', password: 'outra-boa-1' })).resolves.toMatchObject({ user: { id: user.id } });
    await expect(service.changePassword('ninguem', { atual: 'a', nova: 'outra-boa-1' })).rejects.toMatchObject({ status: 404 });
  });

  it('elimina a conta e publica utilizador.eliminado', async () => {
    const { service, events } = setup();
    const { user } = await service.register({ username: 'rita', email: 'r@x.pt', password: 'segredo123' });
    await service.deleteMe(user.id);
    expect(events.publish).toHaveBeenLastCalledWith('utilizador.eliminado', { userId: user.id });
  });
});
