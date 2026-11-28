import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

import { API_URL } from "../api/client";
import * as fixtures from "./fixtures";

export const url = (path: string) => `${API_URL}${path}`;

/** A fake backend with the happy path for every public endpoint. Tests override what they need. */
export const defaultHandlers = [
  http.get(url("/config/"), () => HttpResponse.json(fixtures.region)),
  http.get(url("/categories/"), () => HttpResponse.json(fixtures.categories)),
  http.get(url("/neighborhoods/"), () => HttpResponse.json(fixtures.neighborhoods)),
  http.get(url("/promotions/"), () => HttpResponse.json(fixtures.page([fixtures.promotion]))),
  http.get(url("/establishments/"), () =>
    HttpResponse.json(fixtures.page([fixtures.establishment])),
  ),
  http.get(url("/establishments/:slug/"), ({ params }) =>
    params.slug === fixtures.establishment.slug
      ? HttpResponse.json(fixtures.establishment)
      : HttpResponse.json({ detail: "Não encontrado." }, { status: 404 }),
  ),
];

export const server = setupServer(...defaultHandlers);
