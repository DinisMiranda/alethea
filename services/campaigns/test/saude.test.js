import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

// O Swarm usa /live no healthcheck: se dependesse da base de dados, uma troca de primário no
// PostgreSQL faria o Swarm matar réplicas sãs. O /health continua a dizer o estado real.
describe('liveness e readiness', () => {
  const app = createApp({ service: {}, health: async () => { throw new Error('BD em baixo'); } });

  it('/live responde 200 mesmo com a base de dados em baixo', async () => {
    const res = await request(app).get('/live');
    expect(res.status).toBe(200);
    expect(res.headers['x-instance']).toBeTruthy();
  });

  it('/health responde 503 quando a base de dados não responde', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(503);
    expect(res.body.status).toBe('degraded');
  });
});
