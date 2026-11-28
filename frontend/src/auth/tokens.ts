import type { TokenPair } from "../api/types";

const REFRESH_KEY = "guia-promocoes.refresh";

/**
 * The access token lives only in memory; the refresh token is persisted so a session survives
 * a page reload. Trade-off documented in docs/adr: localStorage is readable by injected scripts,
 * but httpOnly cookies would require the API and the site on the same site.
 */
let accessToken: string | null = null;
const listeners = new Set<() => void>();

export const tokens = {
  access(): string | null {
    return accessToken;
  },

  refresh(): string | null {
    try {
      return localStorage.getItem(REFRESH_KEY);
    } catch {
      // Storage can be blocked (private mode, browser policy): behave as logged out.
      return null;
    }
  },

  save(pair: TokenPair): void {
    accessToken = pair.access;
    try {
      localStorage.setItem(REFRESH_KEY, pair.refresh);
    } catch {
      // Without storage the session still works until the page is reloaded.
    }
  },

  clear(): void {
    accessToken = null;
    try {
      localStorage.removeItem(REFRESH_KEY);
    } catch {
      // Nothing persisted to remove.
    }
    listeners.forEach((listener) => {
      listener();
    });
  },

  /** Called when the session ends without the user asking (refresh token expired or revoked). */
  onClear(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
