import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { tokens } from "../auth/tokens";
import { server, url } from "../test/server";
import { ApiError, request } from "./client";

function trackRefreshes(newAccess = "new-access") {
  const calls: unknown[] = [];
  server.use(
    http.post(url("/auth/token/refresh/"), async ({ request: req }) => {
      calls.push(await req.json());
      return HttpResponse.json({ access: newAccess, refresh: "rotated-refresh" });
    }),
  );
  return calls;
}

function protectedEndpoint(validToken: string) {
  server.use(
    http.get(url("/auth/me/"), ({ request: req }) =>
      req.headers.get("Authorization") === `Bearer ${validToken}`
        ? HttpResponse.json({ ok: true })
        : HttpResponse.json({ detail: "Token inválido." }, { status: 401 }),
    ),
  );
}

describe("request", () => {
  it("does not send credentials to public endpoints", async () => {
    tokens.save({ access: "access", refresh: "refresh" });
    let authorization: string | null = "unset";
    server.use(
      http.get(url("/categories/"), ({ request: req }) => {
        authorization = req.headers.get("Authorization");
        return HttpResponse.json([]);
      }),
    );

    await request("/categories/");

    expect(authorization).toBeNull();
  });

  it("renews an expired access token once and retries", async () => {
    tokens.save({ access: "expired", refresh: "refresh" });
    const refreshes = trackRefreshes();
    protectedEndpoint("new-access");

    await expect(request("/auth/me/", { auth: true })).resolves.toEqual({ ok: true });

    expect(refreshes).toEqual([{ refresh: "refresh" }]);
    expect(tokens.refresh()).toBe("rotated-refresh");
  });

  it("shares a single renewal between parallel requests", async () => {
    tokens.save({ access: "expired", refresh: "refresh" });
    const refreshes = trackRefreshes();
    protectedEndpoint("new-access");

    await Promise.all([
      request("/auth/me/", { auth: true }),
      request("/auth/me/", { auth: true }),
      request("/auth/me/", { auth: true }),
    ]);

    expect(refreshes).toHaveLength(1);
  });

  it("ends the session when the refresh token is rejected", async () => {
    tokens.save({ access: "expired", refresh: "revoked" });
    server.use(
      http.post(url("/auth/token/refresh/"), () =>
        HttpResponse.json({ detail: "Token inválido." }, { status: 401 }),
      ),
    );
    protectedEndpoint("never");

    await expect(request("/auth/me/", { auth: true })).rejects.toMatchObject({ status: 401 });

    expect(tokens.refresh()).toBeNull();
    expect(tokens.access()).toBeNull();
  });

  it("exposes DRF validation errors", async () => {
    server.use(
      http.post(url("/auth/register/"), () =>
        HttpResponse.json({ email: ["Já existe uma conta com este e-mail."] }, { status: 400 }),
      ),
    );

    const error: unknown = await request("/auth/register/", { method: "POST", body: {} }).catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).fieldErrors).toEqual({
      email: ["Já existe uma conta com este e-mail."],
    });
  });

  it("keeps non-JSON error bodies as text", async () => {
    server.use(
      http.get(
        url("/categories/"),
        () => new HttpResponse("<h1>Bad gateway</h1>", { status: 502 }),
      ),
    );

    await expect(request("/categories/")).rejects.toMatchObject({
      status: 502,
      body: "<h1>Bad gateway</h1>",
    });
  });
});
