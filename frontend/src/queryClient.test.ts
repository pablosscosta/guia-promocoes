import { describe, expect, it } from "vitest";

import { ApiError } from "./api/client";
import { queryKeys } from "./api/queries";
import { createQueryClient, REGION_ATTEMPTS, regionRetryDelay } from "./queryClient";

type RetryFn = (failureCount: number, error: Error) => boolean;

describe("createQueryClient", () => {
  const client = createQueryClient();
  const regionRetry = client.getQueryDefaults(queryKeys.region).retry as RetryFn;
  const defaultRetry = client.getDefaultOptions().queries?.retry as RetryFn;
  const networkError = new TypeError("Failed to fetch");

  it("keeps asking for the region settings for about two minutes while the API wakes up", () => {
    const delays = Array.from({ length: REGION_ATTEMPTS }, (_, index) => regionRetryDelay(index));
    const totalSeconds = delays.reduce((sum, delay) => sum + delay, 0) / 1000;

    expect(regionRetry(REGION_ATTEMPTS - 1, networkError)).toBe(true);
    expect(regionRetry(REGION_ATTEMPTS, networkError)).toBe(false);
    expect(Math.max(...delays)).toBe(30_000);
    expect(totalSeconds).toBeGreaterThanOrEqual(90);
    expect(totalSeconds).toBeLessThanOrEqual(150);
  });

  it("gives up on other requests after two attempts", () => {
    expect(defaultRetry(1, networkError)).toBe(true);
    expect(defaultRetry(2, networkError)).toBe(false);
  });

  it("never retries client errors, which would not change", () => {
    const notFound = new ApiError(404, {});

    expect(regionRetry(0, notFound)).toBe(false);
    expect(defaultRetry(0, notFound)).toBe(false);
    expect(regionRetry(0, new ApiError(503, {}))).toBe(true);
  });
});
