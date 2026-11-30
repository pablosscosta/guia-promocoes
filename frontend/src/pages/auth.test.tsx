import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { tokens } from "../auth/tokens";
import * as fixtures from "../test/fixtures";
import { useMerchantApi } from "../test/merchantApi";
import { renderApp } from "../test/render";
import { server, url } from "../test/server";

describe("login", () => {
  it("takes the merchant to the panel", async () => {
    useMerchantApi();
    const { user } = renderApp("/entrar");

    await user.type(await screen.findByLabelText("Usuário"), "bardaorla");
    await user.type(screen.getByLabelText("Senha"), "Senha-correta-123");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Meu painel" }),
    ).toBeInTheDocument();
    expect(tokens.refresh()).toBe("refresh-token");
  });

  it("explains wrong credentials", async () => {
    useMerchantApi();
    const { user } = renderApp("/entrar");

    await user.type(await screen.findByLabelText("Usuário"), "bardaorla");
    await user.type(screen.getByLabelText("Senha"), "errada");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Usuário ou senha incorretos.");
  });

  it("explains the rate limit", async () => {
    server.use(
      http.post(url("/auth/token/"), () =>
        HttpResponse.json({ detail: "Muitas requisições." }, { status: 429 }),
      ),
    );
    const { user } = renderApp("/entrar");

    await user.type(await screen.findByLabelText("Usuário"), "x");
    await user.type(screen.getByLabelText("Senha"), "y");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/Muitas tentativas/);
  });

  it("sends visitors of the panel to login and back to where they were going", async () => {
    useMerchantApi();
    const { user, router } = renderApp("/painel/promocoes/nova");

    await user.type(await screen.findByLabelText("Usuário"), "bardaorla");
    await user.type(screen.getByLabelText("Senha"), "Senha-correta-123");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByRole("heading", { name: "Nova promoção" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/painel/promocoes/nova");
  });

  it("logs out from the header", async () => {
    useMerchantApi();
    let revoked: unknown = null;
    server.use(
      http.post(url("/auth/logout/"), async ({ request }) => {
        revoked = await request.json();
        return HttpResponse.json({});
      }),
    );
    const { user } = renderApp("/painel", { loggedIn: true });

    const nav = await screen.findByRole("navigation", { name: "Navegação principal" });
    await user.click(await within(nav).findByRole("button", { name: "Sair" }));

    expect(await within(nav).findByRole("link", { name: "Entrar" })).toBeInTheDocument();
    expect(revoked).toEqual({ refresh: "refresh-token" });
    expect(tokens.refresh()).toBeNull();
  });
});

describe("demo login", () => {
  it("is offered on demonstration instances and opens the panel", async () => {
    useMerchantApi();
    server.use(
      http.get(url("/config/"), () =>
        HttpResponse.json({
          ...fixtures.region,
          demo_login: { username: "bardaorla", password: "Senha-correta-123" },
        }),
      ),
    );
    const { user } = renderApp("/entrar");

    const demo = await screen.findByRole("region", { name: "Conta de demonstração" });
    expect(within(demo).getByText("bardaorla")).toBeInTheDocument();
    expect(within(demo).getByText("Senha-correta-123")).toBeInTheDocument();
    await user.click(
      within(demo).getByRole("button", { name: "Entrar com a conta de demonstração" }),
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: "Meu painel" }),
    ).toBeInTheDocument();
  });

  it("is not shown outside demonstration instances", async () => {
    renderApp("/entrar");

    await screen.findByRole("heading", { name: "Entrar no painel" });

    expect(screen.queryByRole("region", { name: "Conta de demonstração" })).not.toBeInTheDocument();
  });
});

describe("sign-up", () => {
  async function fillForm(user: ReturnType<typeof renderApp>["user"]) {
    await user.type(await screen.findByLabelText("Usuário"), "bardaorla");
    await user.type(screen.getByLabelText("E-mail"), "contato@bardaorla.example");
    await user.type(screen.getByLabelText("Senha"), "123");
    await user.type(screen.getByLabelText("Nome"), "Bar da Orla");
    await user.type(screen.getByLabelText("Endereço"), "Av. Beira-Rio, s/n");
    await user.selectOptions(await screen.findByLabelText("Bairro"), "Orla");
    await user.click(screen.getByRole("checkbox", { name: "Bares" }));
  }

  it("shows the API's validation messages next to each field", async () => {
    let payload: unknown = null;
    server.use(
      http.post(url("/auth/register/"), async ({ request }) => {
        payload = await request.json();
        return HttpResponse.json(
          {
            password: ["Esta senha é muito curta."],
            establishment: { address: ["Endereço inválido."] },
          },
          { status: 400 },
        );
      }),
    );
    const { user } = renderApp("/cadastro");

    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Criar conta" }));

    expect(await screen.findByText("Esta senha é muito curta.")).toBeInTheDocument();
    expect(screen.getByLabelText("Senha")).toHaveAccessibleDescription("Esta senha é muito curta.");
    expect(screen.getByLabelText("Endereço")).toHaveAccessibleDescription("Endereço inválido.");
    expect(payload).toMatchObject({
      username: "bardaorla",
      establishment: { name: "Bar da Orla", neighborhood: 2, categories: [1] },
    });
  });

  it("logs the new merchant in and opens the panel", async () => {
    useMerchantApi();
    server.use(
      http.post(url("/auth/register/"), () =>
        HttpResponse.json(
          { user: fixtures.me, access: "access-token", refresh: "refresh-token" },
          { status: 201 },
        ),
      ),
    );
    const { user } = renderApp("/cadastro");

    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Criar conta" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Meu painel" }),
    ).toBeInTheDocument();
  });
});
