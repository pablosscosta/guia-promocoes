import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import * as fixtures from "../test/fixtures";
import { renderApp } from "../test/render";
import { server, url } from "../test/server";

describe("HomePage", () => {
  it("presents the configured region and today's promotions", async () => {
    let todayFilter: string | null = null;
    server.use(
      http.get(url("/promotions/"), ({ request }) => {
        todayFilter = new URL(request.url).searchParams.get("available_today");
        return HttpResponse.json(fixtures.page([fixtures.promotion]));
      }),
    );

    renderApp("/");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Promoções em Cidade Teste" }),
    ).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Happy hour" })).toBeInTheDocument();
    expect(screen.getByText(/R\$\s12,00/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Promoções de Teste - Cidade Teste" }),
    ).toBeInTheDocument();
    expect(document.title).toBe("Promoções de Teste - Cidade Teste");
    expect(todayFilter).toBe("true");
  });

  it("shows the demo notice only when the region defines one", async () => {
    server.use(
      http.get(url("/config/"), () =>
        HttpResponse.json({ ...fixtures.region, demo_notice: "Dados fictícios." }),
      ),
    );

    renderApp("/");

    expect(await screen.findByText("Dados fictícios.")).toBeInTheDocument();
  });

  it("asks to retry when the region settings cannot be loaded", async () => {
    server.use(http.get(url("/config/"), () => HttpResponse.json(null, { status: 503 })));

    renderApp("/");

    expect(await screen.findByRole("button", { name: "Tentar de novo" })).toBeInTheDocument();
  });

  it("says so when no promotion is valid today", async () => {
    server.use(http.get(url("/promotions/"), () => HttpResponse.json(fixtures.page([]))));

    renderApp("/");

    expect(await screen.findByText(/Nenhuma promoção válida hoje/)).toBeInTheDocument();
  });
});
