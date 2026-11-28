import type { RouteObject } from "react-router";

import { Layout } from "./components/Layout";
import { EstablishmentPage } from "./pages/EstablishmentPage";
import { EstablishmentsPage } from "./pages/EstablishmentsPage";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/merchant/DashboardPage";
import { EditEstablishmentPage } from "./pages/merchant/EditEstablishmentPage";
import { EditPromotionPage, NewPromotionPage } from "./pages/merchant/PromotionFormPage";
import { RequireMerchant } from "./pages/merchant/RequireMerchant";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PromotionsPage } from "./pages/PromotionsPage";
import { RegisterPage } from "./pages/RegisterPage";

/** Shared by the browser router and by the tests' memory router. */
export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "promocoes", element: <PromotionsPage /> },
      { path: "estabelecimentos", element: <EstablishmentsPage /> },
      { path: "estabelecimentos/:slug", element: <EstablishmentPage /> },
      { path: "entrar", element: <LoginPage /> },
      { path: "cadastro", element: <RegisterPage /> },
      {
        path: "painel",
        element: <RequireMerchant />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: "estabelecimento", element: <EditEstablishmentPage /> },
          { path: "promocoes/nova", element: <NewPromotionPage /> },
          { path: "promocoes/:id", element: <EditPromotionPage /> },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];
