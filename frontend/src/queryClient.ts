import { QueryClient } from "@tanstack/react-query";

import { ApiError } from "./api/client";
import { queryKeys } from "./api/queries";

/** Ordinary requests give up quickly: the page shows an error with a retry button. */
const DEFAULT_ATTEMPTS = 2;

/**
 * The region settings gate the whole app, and on a free host the API may take about a minute to
 * wake up. Backing off 1, 2, 4, 8, 16, 30, 30 and 30 seconds keeps trying for about two minutes.
 */
export const REGION_ATTEMPTS = 8;
const MAX_RETRY_DELAY_MS = 30_000;

/** Client errors (404, 403...) will not change by retrying; network blips and 5xx might. */
function retryUpTo(attempts: number) {
  return (failureCount: number, error: Error) =>
    !(error instanceof ApiError && error.status < 500) && failureCount < attempts;
}

export function regionRetryDelay(attemptIndex: number): number {
  return Math.min(1000 * 2 ** attemptIndex, MAX_RETRY_DELAY_MS);
}

export function createQueryClient(): QueryClient {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        retry: retryUpTo(DEFAULT_ATTEMPTS),
        refetchOnWindowFocus: false,
      },
    },
  });
  client.setQueryDefaults(queryKeys.region, {
    retry: retryUpTo(REGION_ATTEMPTS),
    retryDelay: regionRetryDelay,
  });
  return client;
}
