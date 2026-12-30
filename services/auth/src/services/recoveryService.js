import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { HttpError } from '../lib/errors.js';

// Sem I, O, 0 e 1, que se confundem ao copiar do email. 32^8 combinações e 5 tentativas por código.
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const TAMANHO = 8;

const gerarCodigo = () => Array.from({ length: TAMANHO }, () => ALFABETO[randomInt(ALFABETO.length)]).join('');
const resumo = (codigo) => createHash('sha256').update(codigo).digest('hex');
const iguais = (a, b) => timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Recuperação da palavra-passe com um código temporário enviado por email. */
export function createRecoveryService({ recoveries, enviar }) {
  return {
    async pedir(email) {
      const codigo = gerarCodigo();
      const codeHash = resumo(codigo);
      if (!(await recoveries.guardar(email, codeHash))) return;
      try {
        await enviar({ para: email, codigo });
      } catch (err) {
        await recoveries.anular(email, codeHash);
        throw err;
      }
    },

    async redefinir({ email, codigo, password }) {
      // O mesmo erro em todos os casos, para não revelar se a conta existe.
      const invalido = () => new HttpError(400, 'Código errado ou expirado. Pede um novo.');
      const pedido = await recoveries.tentar(email);
      if (!pedido || !iguais(pedido.codeHash, resumo(codigo))) throw invalido();
      const passwordHash = await bcrypt.hash(password, 10);
      if (!(await recoveries.concluir(pedido.userId, pedido.codeHash, passwordHash))) throw invalido();
    },
  };
}
