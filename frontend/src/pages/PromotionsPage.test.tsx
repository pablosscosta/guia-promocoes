import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import * as fixtures from "../test/fixtures";
import { renderApp } from "../test/render";
import { server, url } from "../test/server";

function recordPromotionQueries() {
  const queries: URLSearchParams[] = [];
  server.use(
    http.get(url("/promotions/"), ({ request }) => {
      queries.push(new URL(request.url).searchParams);
      return HttpResponse.json(fixtures.page([fixtures.promotion]));
    }),
  );
  return queries;
}

describe("PromotionsPage", () => {
  it("filters by neighborhood and keeps the filter in the URL", async () => {
    const queries = recordPromotionQueries();
    const { user, router } = renderApp("/promocoes");
    await screen.findByRole("heading", { name: "Happy hour" });

    await user.selectOptions(await screen.findByRole("combobox", { name: "Bairro" }), "Orla");

    await waitFor(() => {
      expect(queries.at(-1)?.get("neighborhood")).toBe("orla");
    });
    expect(router.state.location.search).toBe("?bairro=orla");
  });

  it("reads filters from the URL, so a filtered list can be shared", async () => {
    const queries = recordPromotionQueries();

    renderApp("/promocoes?categoria=bares&quando=hoje&busca=chope");

    await waitFor(() => {
      expect(queries.length).toBeGreaterThan(0);
    });
    const query = queries.at(-1);
    expect(query?.get("category")).toBe("bares");
    expect(query?.get("available_today")).toBe("true");
    expect(query?.get("search")).toBe("chope");
    expect(await screen.findByRole("combobox", { name: "Categoria" })).toHaveValue("bares");
    expect(screen.getByRole("button", { name: "Hoje" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("combobox", { name: "Quando" })).toHaveValue("hoje");
  });

  it("shows how the promotion can be used", async () => {
    renderApp("/promocoes");

    const card = (await screen.findByRole("heading", { name: "Happy hour" })).closest("article");

    expect(card).toHaveTextContent(/qui\.? e sex\.?/);
    expect(card).toHaveTextContent(/de\s*R\$\s24,00/);
    expect(card).toHaveTextContent(/por\s*R\$\s12,00/);
  });

  it("shows the last day the promotion can really be used", async () => {
    server.use(
      http.get(url("/promotions/"), () =>
        HttpResponse.json(
          fixtures.page([{ ...fixtures.promotion, weekdays: [4, 5, 6], ends_on: "2027-01-27" }]),
        ),
      ),
    );

    renderApp("/promocoes");

    const card = (await screen.findByRole("heading", { name: "Happy hour" })).closest("article");
    expect(card).toHaveTextContent("Até dom., 24/01/2027");
  });

  it("follows the page the API actually served", async () => {
    const queries: URLSearchParams[] = [];
    server.use(
      http.get(url("/promotions/"), ({ request }) => {
        queries.push(new URL(request.url).searchParams);
        return HttpResponse.json({
          ...fixtures.page([fixtures.promotion]),
          page: 2,
          total_pages: 2,
        });
      }),
    );
    const { user, router } = renderApp("/promocoes?pagina=99");

    expect(await screen.findByText("Página 2 de 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Próxima" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Anterior" }));

    expect(router.state.location.search).toBe("?pagina=1");
    expect(queries.map((query) => query.get("page"))).toEqual(["99", "1"]);
  });

  it("shows no empty photo frame while promotions have no pictures", async () => {
    renderApp("/promocoes");

    const card = (await screen.findByRole("heading", { name: "Happy hour" })).closest("article");

    expect(card?.firstElementChild).toHaveTextContent("Happy hour");
    expect(screen.queryByText(/Imagem do produto/)).not.toBeInTheDocument();
  });

  it("shows the discount, readable by screen readers", async () => {
    server.use(
      http.get(url("/promotions/"), () =>
        HttpResponse.json(
          fixtures.page([{ ...fixtures.promotion, regular_price: "19.00", promo_price: "15.00" }]),
        ),
      ),
    );

    renderApp("/promocoes");

    const card = (await screen.findByRole("heading", { name: "Happy hour" })).closest("article");
    expect(card).toHaveTextContent("-21%");
    expect(within(card as HTMLElement).getByText("21% de desconto")).toHaveClass("sr-only");
  });

  it("shows no discount when there is no regular price to compare", async () => {
    server.use(
      http.get(url("/promotions/"), () =>
        HttpResponse.json(fixtures.page([{ ...fixtures.promotion, regular_price: null }])),
      ),
    );

    renderApp("/promocoes");

    const card = (await screen.findByRole("heading", { name: "Happy hour" })).closest("article");
    expect(card).not.toHaveTextContent("%");
  });

  it("shows consecutive days as a range", async () => {
    server.use(
      http.get(url("/promotions/"), () =>
        HttpResponse.json(fixtures.page([{ ...fixtures.promotion, weekdays: [0, 1, 2, 3, 4] }])),
      ),
    );

    renderApp("/promocoes");

    const card = (await screen.findByRole("heading", { name: "Happy hour" })).closest("article");
    expect(card).toHaveTextContent("seg. a sex.");
  });

  it("explains an empty result", async () => {
    server.use(http.get(url("/promotions/"), () => HttpResponse.json(fixtures.page([]))));

    renderApp("/promocoes?bairro=centro");

    expect(await screen.findByText(/Nenhuma promoção encontrada/)).toBeInTheDocument();
  });

  it("recovers from a failed load with retry", async () => {
    let fail = true;
    server.use(
      http.get(url("/promotions/"), () =>
        fail
          ? HttpResponse.json(null, { status: 500 })
          : HttpResponse.json(fixtures.page([fixtures.promotion])),
      ),
    );
    const { user } = renderApp("/promocoes");

    const retry = await screen.findByRole("button", { name: "Tentar de novo" });
    fail = false;
    await user.click(retry);

    expect(await screen.findByRole("heading", { name: "Happy hour" })).toBeInTheDocument();
  });
});
