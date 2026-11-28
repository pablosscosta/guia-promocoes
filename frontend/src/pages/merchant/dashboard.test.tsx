import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import * as fixtures from "../../test/fixtures";
import { useMerchantApi } from "../../test/merchantApi";
import { renderApp } from "../../test/render";
import { server, url } from "../../test/server";

describe("merchant panel", () => {
  it("lists the merchant's promotions with their status", async () => {
    useMerchantApi([
      fixtures.merchantPromotion,
      { ...fixtures.merchantPromotion, id: 11, title: "Rodízio", is_active: false },
    ]);

    renderApp("/painel", { loggedIn: true });

    const happyHour = (await screen.findByRole("heading", { name: /Happy hour/ })).closest(
      "article",
    );
    const rodizio = screen.getByRole("heading", { name: /Rodízio/ }).closest("article");
    expect(happyHour).toHaveTextContent("Ativa");
    expect(rodizio).toHaveTextContent("Inativa");
  });

  it("creates a promotion and returns to the panel", async () => {
    const api = useMerchantApi();
    const { user } = renderApp("/painel/promocoes/nova", { loggedIn: true });

    await user.type(await screen.findByLabelText("Título"), "Combo da quinta");
    await user.type(screen.getByLabelText(/Preço normal/), "4500");
    await user.type(screen.getByLabelText(/Preço promocional/), "34,90");
    expect(screen.getByLabelText(/Preço normal/)).toHaveDisplayValue(/^R\$\s45,00$/);
    expect(screen.getByLabelText(/Preço promocional/)).toHaveDisplayValue(/^R\$\s34,90$/);
    const days = screen.getByRole("group", { name: "Dias da semana" });
    for (const day of [
      "segunda-feira",
      "terça-feira",
      "quarta-feira",
      "sexta-feira",
      "sábado",
      "domingo",
    ]) {
      await user.click(within(days).getByRole("checkbox", { name: day }));
    }
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByRole("heading", { name: /Combo da quinta/ })).toBeInTheDocument();
    expect(api.requests).toContainEqual(
      expect.objectContaining({
        method: "POST",
        body: expect.objectContaining({
          title: "Combo da quinta",
          regular_price: "45.00",
          promo_price: "34.90",
          weekdays: [3],
          ends_on: null,
          is_active: true,
        }) as unknown,
      }),
    );
  });

  it("shows validation errors from the API on the form", async () => {
    useMerchantApi();
    server.use(
      http.post(url("/merchant/promotions/"), () =>
        HttpResponse.json(
          { promo_price: ["O preço promocional deve ser menor que o normal."] },
          { status: 400 },
        ),
      ),
    );
    const { user } = renderApp("/painel/promocoes/nova", { loggedIn: true });

    await user.type(await screen.findByLabelText("Título"), "Promoção errada");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByLabelText(/Preço promocional/)).toHaveAccessibleDescription(
      /O preço promocional deve ser menor que o normal\./,
    );
  });

  it("deactivates a promotion", async () => {
    const api = useMerchantApi([fixtures.merchantPromotion]);
    const { user } = renderApp("/painel", { loggedIn: true });

    await user.click(await screen.findByRole("button", { name: "Desativar" }));

    expect(await screen.findByRole("button", { name: "Ativar" })).toBeInTheDocument();
    expect(api.requests).toContainEqual({
      method: "PATCH",
      path: "/api/merchant/promotions/10/",
      body: { is_active: false },
    });
  });

  it("asks for confirmation inside the card before deleting", async () => {
    const api = useMerchantApi([fixtures.merchantPromotion]);
    const { user } = renderApp("/painel", { loggedIn: true });
    const deletes = () => api.requests.filter((request) => request.method === "DELETE");

    const remove = await screen.findByRole("button", { name: "Excluir" });
    await user.click(remove);
    const confirmation = screen.getByRole("group", {
      name: 'Confirmar exclusão de "Happy hour"',
    });
    expect(within(confirmation).getByRole("button", { name: "Cancelar" })).toHaveFocus();

    await user.click(within(confirmation).getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("group", { name: /Confirmar exclusão/ })).not.toBeInTheDocument();
    expect(deletes()).toHaveLength(0);

    await user.click(remove);
    await user.click(screen.getByRole("button", { name: "Confirmar exclusão" }));

    expect(await screen.findByText("Você ainda não cadastrou promoções.")).toBeInTheDocument();
    expect(deletes()).toHaveLength(1);
  });

  it("edits an existing promotion with its current values", async () => {
    const api = useMerchantApi([fixtures.merchantPromotion]);
    const { user } = renderApp("/painel/promocoes/10", { loggedIn: true });

    const title = await screen.findByLabelText("Título");
    expect(title).toHaveValue("Happy hour");
    expect(screen.getByLabelText(/Preço promocional/)).toHaveDisplayValue(/^R\$\s12,00$/);
    await user.clear(title);
    await user.type(title, "Happy hour estendido");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(
      await screen.findByRole("heading", { name: /Happy hour estendido/ }),
    ).toBeInTheDocument();
    expect(api.requests).toContainEqual(
      expect.objectContaining({ method: "PATCH", path: "/api/merchant/promotions/10/" }),
    );
  });
});
