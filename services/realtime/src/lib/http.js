import { HttpError } from './errors.js';

/** Chamada síncrona a outro serviço, com tempo limite e uma nova tentativa. */
export async function callService(url, { token, timeoutMs = 2000, retries = 1, ...init } = {}) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        ...init,
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers },
      });
      const body = res.status === 204 ? null : await res.json().catch(() => null);
      return { status: res.status, body };
    } catch (err) {
      if (attempt === retries) throw new HttpError(503, 'Um serviço dependente não está disponível. Tenta daqui a pouco.', { url, err: err.message });
    } finally {
      clearTimeout(timer);
    }
  }
}
