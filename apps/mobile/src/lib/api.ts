import { Platform } from 'react-native';

/**
 * Cliente HTTP da app. Fala só com o API Gateway (ponto único de entrada do backend de SIC).
 * Define EXPO_PUBLIC_API_URL em apps/mobile/.env (ex.: http://192.168.1.10:8080, ou o porto de GATEWAY_PORT).
 */
const DEFINIDO = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080';

/**
 * Na web, a API está na mesma máquina que serve a página: usa-se o endereço da página com o porto
 * de EXPO_PUBLIC_API_URL. Assim a versão PC não parte quando o IP do Mac muda na rede.
 */
function urlDaApi(): string {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return DEFINIDO;
  try {
    const u = new URL(DEFINIDO);
    const local = /^(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(u.hostname);
    if (!local) return DEFINIDO;
    u.hostname = window.location.hostname;
    return u.toString().replace(/\/$/, '');
  } catch {
    return DEFINIDO;
  }
}

export const API_URL = urlDaApi();

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

/** Mensagem a mostrar num campo para um erro da API (ou nada). Permite trocar a mensagem por código, ex.: { 404: 'Não existe.' }. */
export function erroDe(error: unknown, porCodigo: Record<number, string> = {}): string | undefined {
  if (!(error instanceof ApiError)) return undefined;
  return porCodigo[error.status] ?? error.message;
}

let tokenProvider: () => string | null = () => null;
export function setTokenProvider(fn: () => string | null) {
  tokenProvider = fn;
}

// Chamado quando a API recusa o token guardado (expirou ou é inválido): a app termina a sessão.
let onUnauthorized: () => void = () => {};
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  const token = tokenProvider();
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      ...rest,
      headers: {
        Accept: 'application/json',
        ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch {
    throw new ApiError(0, 'Não foi possível ligar ao servidor. Confirma a tua ligação.');
  }
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token && token === tokenProvider()) onUnauthorized();
    const message = (body as { message?: string } | null)?.message ?? 'Algo correu mal. Tenta outra vez.';
    throw new ApiError(res.status, message, body);
  }
  return body as T;
}
