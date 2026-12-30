import { Platform } from 'react-native';
import { marcarLigacao } from './ligacao';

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

/** Pedido com tempo limite: sem ele, um servidor desligado na rede local deixa a app à espera mais de um minuto. */
async function pedir(url: string, init: RequestInit, limite: number): Promise<Response> {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), limite);
  try {
    return await fetch(url, { ...init, signal: c.signal });
  } catch {
    // Se passou o limite, não se sabe se o servidor chegou a tratar o pedido (ver useRolar).
    throw new ApiError(0, 'Não foi possível ligar ao servidor. Confirma a tua ligação.', { expirou: c.signal.aborted });
  } finally {
    clearTimeout(t);
  }
}

/** O pedido falhou antes de chegar ao servidor (sem rede ou servidor desligado). */
export const semLigacao = (e: unknown) => e instanceof ApiError && e.status === 0;
export const expirou = (e: unknown) => semLigacao(e) && !!((e as ApiError).details as { expirou?: boolean } | undefined)?.expirou;

/** Pergunta ao gateway se está vivo. Na web, o /health não tem CORS: basta que responda. */
export async function provarLigacao(limite = 3000): Promise<boolean> {
  const web = Platform.OS === 'web';
  const vivo = await pedir(`${API_URL}/health`, web ? { mode: 'no-cors', cache: 'no-store' } : {}, limite).then((r) => web || r.ok, () => false);
  marcarLigacao(vivo);
  return vivo;
}

export async function api<T>(path: string, init: RequestInit & { json?: unknown; limite?: number } = {}): Promise<T> {
  const { json, headers, limite = 10_000, ...rest } = init;
  const token = tokenProvider();
  let res: Response;
  try {
    res = await pedir(`${API_URL}/api${path}`, {
      ...rest,
      headers: {
        Accept: 'application/json',
        ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    }, limite);
  } catch (e) {
    marcarLigacao(false);
    throw e;
  }
  marcarLigacao(true);
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token && token === tokenProvider()) onUnauthorized();
    const message = (body as { message?: string } | null)?.message ?? 'Algo correu mal. Tenta outra vez.';
    throw new ApiError(res.status, message, body);
  }
  return body as T;
}
