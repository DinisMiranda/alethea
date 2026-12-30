// Testa a recuperação da palavra-passe contra o backend de desenvolvimento, com a base de dados
// verdadeira e o código lido do Mailpit. Uso: API=http://localhost:8080 node infra/scripts/testar-recuperacao.mjs
import assert from 'node:assert/strict';

const API = process.env.API ?? 'http://localhost:8080';
const MAILPIT = process.env.MAILPIT ?? 'http://localhost:8025';
const username = `recupera${Date.now()}`;
const email = `${username}@exemplo.pt`;

const pedir = (method, rota, body, token) => fetch(`${API}/api${rota}`, {
  method,
  headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
  body: body && JSON.stringify(body),
});
const estado = async (esperado, nome, ...args) => {
  const res = await pedir(...args);
  assert.equal(res.status, esperado, nome);
  console.log(`ok  ${nome} (${res.status})`);
  return res;
};
async function mensagens() {
  const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);
  return (await res.json()).messages;
}

await estado(201, 'registar', 'POST', '/auth/register', { username, email, password: 'antiga-123' });
await estado(202, 'pedir código', 'POST', '/auth/password/forgot', { email });
let recebidas = [];
for (let i = 0; i < 40 && !recebidas.length; i++) {
  await new Promise((r) => setTimeout(r, 250));
  recebidas = await mensagens();
}
assert.equal(recebidas.length, 1, 'chegou um email');
const { Text } = await (await fetch(`${MAILPIT}/api/v1/message/${recebidas[0].ID}`)).json();
const code = Text.match(/código é (\w{8})/)[1];

const redefinir = (c) => ['POST', '/auth/password/reset', { email, code: c, password: 'nova-12345' }];
await estado(400, 'código errado', ...redefinir('AAAAAAAA'));
await estado(204, 'código certo', ...redefinir(code));
await estado(400, 'código repetido', ...redefinir(code));
await estado(401, 'login com a palavra-passe antiga', 'POST', '/auth/login', { email, password: 'antiga-123' });
const login = await estado(200, 'login com a palavra-passe nova', 'POST', '/auth/login', { email, password: 'nova-12345' });
await estado(204, 'apagar a conta de teste', 'DELETE', '/users/me', undefined, (await login.json()).accessToken);
