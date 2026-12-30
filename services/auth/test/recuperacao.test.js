import bcrypt from 'bcryptjs';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { createRecoveryService } from '../src/services/recoveryService.js';

/** Imita o recoveryModel em memória, com as mesmas regras do SQL. */
function memoria() {
  const user = { id: 'u1', email: 'rita@x.pt', passwordHash: 'antiga' };
  const estado = { user, pedido: null, agora: 0 };
  const valido = () => estado.pedido && estado.pedido.expira > estado.agora;
  return {
    estado,
    guardar: async (email, codeHash) => {
      if (email !== user.email) return false;
      if (estado.pedido && estado.agora - estado.pedido.criado < 60) return false;
      estado.pedido = { codeHash, criado: estado.agora, expira: estado.agora + 900, tentativas: 0 };
      return true;
    },
    tentar: async (email) => {
      if (email !== user.email || !valido() || estado.pedido.tentativas >= 5) return null;
      estado.pedido.tentativas += 1;
      return { userId: user.id, codeHash: estado.pedido.codeHash };
    },
    anular: async (email, codeHash) => {
      if (email === user.email && estado.pedido?.codeHash === codeHash) estado.pedido = null;
    },
    concluir: async (userId, codeHash, passwordHash) => {
      if (!valido() || estado.pedido.codeHash !== codeHash) return false;
      estado.pedido = null;
      user.passwordHash = passwordHash;
      return true;
    },
  };
}

describe('recuperação da palavra-passe', () => {
  let recoveries, enviar, service;
  const codigo = () => enviar.mock.calls.at(-1)[0].codigo;
  beforeEach(() => {
    recoveries = memoria();
    enviar = vi.fn(async () => {});
    service = createRecoveryService({ recoveries, enviar });
  });

  it('envia um código por email e guarda só o hash', async () => {
    await service.pedir('rita@x.pt');
    expect(enviar).toHaveBeenCalledWith({ para: 'rita@x.pt', codigo: expect.stringMatching(/^[A-HJ-NP-Z2-9]{8}$/) });
    expect(recoveries.estado.pedido.codeHash).not.toContain(codigo());
  });

  it('não envia nada para um email sem conta nem repete antes de 1 minuto', async () => {
    await service.pedir('ninguem@x.pt');
    expect(enviar).not.toHaveBeenCalled();
    await service.pedir('rita@x.pt');
    await service.pedir('rita@x.pt');
    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it('se o email falhar, deixa pedir outro código logo a seguir', async () => {
    enviar.mockRejectedValueOnce(new Error('SMTP em baixo'));
    await expect(service.pedir('rita@x.pt')).rejects.toThrow('SMTP em baixo');
    await service.pedir('rita@x.pt');
    await service.redefinir({ email: 'rita@x.pt', codigo: codigo(), password: 'nova-segura' });
    expect(enviar).toHaveBeenCalledTimes(2);
  });

  it('muda a palavra-passe com o código certo, uma só vez', async () => {
    await service.pedir('rita@x.pt');
    const c = codigo();
    await service.redefinir({ email: 'rita@x.pt', codigo: c, password: 'nova-segura' });
    expect(await bcrypt.compare('nova-segura', recoveries.estado.user.passwordHash)).toBe(true);
    await expect(service.redefinir({ email: 'rita@x.pt', codigo: c, password: 'outra-vez' })).rejects.toMatchObject({ status: 400 });
  });

  it('recusa um código errado e bloqueia ao fim de 5 tentativas', async () => {
    await service.pedir('rita@x.pt');
    for (let i = 0; i < 5; i++) {
      await expect(service.redefinir({ email: 'rita@x.pt', codigo: 'AAAAAAAA', password: 'nova-segura' })).rejects.toMatchObject({ status: 400 });
    }
    await expect(service.redefinir({ email: 'rita@x.pt', codigo: codigo(), password: 'nova-segura' })).rejects.toMatchObject({ status: 400 });
    expect(recoveries.estado.user.passwordHash).toBe('antiga');
  });

  it('recusa um código expirado', async () => {
    await service.pedir('rita@x.pt');
    recoveries.estado.agora = 901;
    await expect(service.redefinir({ email: 'rita@x.pt', codigo: codigo(), password: 'nova-segura' })).rejects.toMatchObject({ status: 400 });
  });

  describe('rotas', () => {
    const app = () => createApp({ users: {}, recoveries, enviar });

    it('responde 202 igual com e sem conta, mesmo que o email falhe', async () => {
      enviar.mockRejectedValue(new Error('SMTP em baixo'));
      const a = await request(app()).post('/api/auth/password/forgot').send({ email: 'Rita@x.pt' });
      const b = await request(app()).post('/api/auth/password/forgot').send({ email: 'ninguem@x.pt' });
      expect([a.status, b.status]).toEqual([202, 202]);
      expect(a.body).toEqual(b.body);
    });

    it('aceita o código em minúsculas e com espaços, e devolve 204', async () => {
      await service.pedir('rita@x.pt');
      const c = codigo().toLowerCase();
      const res = await request(app()).post('/api/auth/password/reset').send({ email: 'rita@x.pt', code: `${c.slice(0, 4)} ${c.slice(4)}`, password: 'nova-segura' });
      expect(res.status).toBe(204);
    });

    it('devolve 400 com uma palavra-passe curta', async () => {
      const res = await request(app()).post('/api/auth/password/reset').send({ email: 'rita@x.pt', code: 'ABCDEFGH', password: 'curta' });
      expect(res.status).toBe(400);
    });
  });
});
