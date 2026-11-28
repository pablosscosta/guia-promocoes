import { tokens } from "../auth/tokens";
import type { TokenPair } from "./types";

export const API_URL = (import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000/api").replace(
  /\/$/,
  "",
);

export type QueryParams = Record<string, string | number | boolean | undefined>;

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  params?: QueryParams;
  /** Sends the access token and renews it once if the API answers 401. */
  auth?: boolean;
  signal?: AbortSignal;
}

/** Field errors as returned by DRF: `{"field": ["message"], "nested": {"field": [...]}}`. */
export type FieldErrors = Record<string, unknown>;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`API respondeu com status ${status}`);
    this.name = "ApiError";
  }

  get fieldErrors(): FieldErrors {
    return isRecord(this.body) ? this.body : {};
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { auth = false } = options;
  if (auth && tokens.access() === null && tokens.refresh() !== null) {
    await renewAccessToken();
  }

  let response = await send(path, options, auth ? tokens.access() : null);
  if (auth && response.status === 401 && (await renewAccessToken())) {
    response = await send(path, options, tokens.access());
  }
  return parse<T>(response);
}

let renewal: Promise<boolean> | null = null;

/**
 * Exchanges the refresh token for a new pair. Concurrent callers share one request: the API
 * rotates refresh tokens, so two parallel renewals would invalidate each other.
 */
export function renewAccessToken(): Promise<boolean> {
  renewal ??= doRenew().finally(() => {
    renewal = null;
  });
  return renewal;
}

async function doRenew(): Promise<boolean> {
  const refresh = tokens.refresh();
  if (refresh === null) {
    return false;
  }
  const response = await send("/auth/token/refresh/", { method: "POST", body: { refresh } }, null);
  if (!response.ok) {
    tokens.clear();
    return false;
  }
  tokens.save((await response.json()) as TokenPair);
  return true;
}

function send(path: string, options: RequestOptions, accessToken: string | null) {
  const headers = new Headers({ Accept: "application/json" });
  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken !== null) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }
  const init: RequestInit = { method: options.method ?? "GET", headers };
  if (options.body !== undefined) {
    init.body = JSON.stringify(options.body);
  }
  if (options.signal !== undefined) {
    init.signal = options.signal;
  }
  return fetch(buildUrl(path, options.params), init);
}

function buildUrl(path: string, params: QueryParams = {}): string {
  const url = new URL(`${API_URL}${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "" && value !== false) {
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

async function parse<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }
  const text = await response.text();
  const body = parseBody(text);
  if (!response.ok) {
    throw new ApiError(response.status, body);
  }
  return body as T;
}

/** Error pages from proxies or a crashed server may not be JSON; keep them as text. */
function parseBody(text: string): unknown {
  if (text === "") {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
