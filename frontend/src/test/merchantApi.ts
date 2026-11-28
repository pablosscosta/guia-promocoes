import { http, HttpResponse } from "msw";

import type { MerchantPromotion, PromotionInput } from "../api/types";
import * as fixtures from "./fixtures";
import { server, url } from "./server";

const ACCESS = "Bearer access-token";

function unauthorized() {
  return HttpResponse.json({ detail: "As credenciais não foram fornecidas." }, { status: 401 });
}

/**
 * In-memory merchant backend: logged in with the token saved by renderApp({ loggedIn: true })
 * or returned by the fake login. Returns the state, so tests can assert what was saved.
 */
export function useMerchantApi(initialPromotions: MerchantPromotion[] = []) {
  const state = {
    promotions: [...initialPromotions],
    requests: [] as { method: string; path: string; body: unknown }[],
    nextId: 100,
  };
  const authorized = (request: Request) => request.headers.get("Authorization") === ACCESS;
  const record = async (request: Request) => {
    const body: unknown =
      request.method === "GET" || request.method === "DELETE" ? null : await request.clone().json();
    state.requests.push({ method: request.method, path: new URL(request.url).pathname, body });
    return body;
  };

  server.use(
    http.post(url("/auth/token/"), async ({ request }) => {
      const body = (await request.json()) as { username: string; password: string };
      return body.password === "Senha-correta-123"
        ? HttpResponse.json({ access: "access-token", refresh: "refresh-token" })
        : HttpResponse.json({ detail: "Credenciais inválidas." }, { status: 401 });
    }),
    http.get(url("/auth/me/"), ({ request }) =>
      authorized(request) ? HttpResponse.json(fixtures.me) : unauthorized(),
    ),
    http.get(url("/merchant/establishment/"), ({ request }) =>
      authorized(request) ? HttpResponse.json(fixtures.establishment) : unauthorized(),
    ),
    http.patch(url("/merchant/establishment/"), async ({ request }) => {
      if (!authorized(request)) return unauthorized();
      await record(request);
      return HttpResponse.json(fixtures.establishment);
    }),
    http.get(url("/merchant/promotions/"), ({ request }) =>
      authorized(request) ? HttpResponse.json(fixtures.page(state.promotions)) : unauthorized(),
    ),
    http.get(url("/merchant/promotions/:id/"), ({ request, params }) => {
      if (!authorized(request)) return unauthorized();
      const found = state.promotions.find((item) => item.id === Number(params.id));
      return found === undefined
        ? HttpResponse.json({ detail: "Não encontrado." }, { status: 404 })
        : HttpResponse.json(found);
    }),
    http.post(url("/merchant/promotions/"), async ({ request }) => {
      if (!authorized(request)) return unauthorized();
      const input = (await record(request)) as PromotionInput;
      const created = { ...fixtures.merchantPromotion, ...input, id: state.nextId++ };
      state.promotions.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
    http.patch(url("/merchant/promotions/:id/"), async ({ request, params }) => {
      if (!authorized(request)) return unauthorized();
      const changes = (await record(request)) as Partial<PromotionInput>;
      state.promotions = state.promotions.map((item) =>
        item.id === Number(params.id) ? { ...item, ...changes } : item,
      );
      return HttpResponse.json(state.promotions.find((item) => item.id === Number(params.id)));
    }),
    http.delete(url("/merchant/promotions/:id/"), async ({ request, params }) => {
      if (!authorized(request)) return unauthorized();
      await record(request);
      state.promotions = state.promotions.filter((item) => item.id !== Number(params.id));
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return state;
}
