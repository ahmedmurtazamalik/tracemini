import type {Config} from './config.js';

export class ApiError extends Error {
  constructor(readonly status: number, detail: string) {
    super(`${status} ${detail}`);
  }
}

export async function api<T = any>(config: Config, url: string, init: RequestInit = {}, agent = true): Promise<T> {
  const token = agent ? config.agentToken : config.userToken;
  const response = await fetch(config.serverUrl.replace(/\/$/, '') + url, {
    ...init,
    headers: {'content-type': 'application/json', ...(token ? {authorization: `Bearer ${token}`} : {}), ...init.headers},
  });
  const text = await response.text();
  if (!response.ok) throw new ApiError(response.status, text);
  return text ? JSON.parse(text) : undefined as T;
}
