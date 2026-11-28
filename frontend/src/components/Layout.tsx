import { Link, NavLink, Outlet, useNavigate } from "react-router";

import { useAuth } from "../auth/context";
import { messages } from "../i18n/messages";
import { useRegion } from "../region/context";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-medium ${
    isActive ? "bg-brand-50 text-brand-800" : "text-muted hover:text-ink"
  }`;

export function Layout() {
  const { region, siteTitle } = useRegion();

  return (
    <div className="flex min-h-screen flex-col">
      {region.demo_notice !== "" && (
        <p className="bg-accent-500 px-4 py-2 text-center text-sm font-medium text-ink">
          {region.demo_notice}
        </p>
      )}
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="text-lg font-bold text-brand-700">
            {siteTitle}
          </Link>
          <nav aria-label={messages.nav.main} className="flex flex-wrap items-center gap-1">
            <NavLink to="/promocoes" className={navLinkClass}>
              {messages.nav.promotions}
            </NavLink>
            <NavLink to="/estabelecimentos" className={navLinkClass}>
              {messages.nav.establishments}
            </NavLink>
            <AccountLinks />
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t border-line bg-white py-6 text-center text-sm text-muted">
        {siteTitle}
      </footer>
    </div>
  );
}

function AccountLinks() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (user === null) {
    return (
      <NavLink to="/entrar" className={navLinkClass}>
        {messages.nav.login}
      </NavLink>
    );
  }

  const handleLogout = async () => {
    await logout();
    await navigate("/");
  };

  return (
    <>
      <NavLink to="/painel" className={navLinkClass}>
        {messages.nav.dashboard}
      </NavLink>
      <button
        type="button"
        onClick={() => void handleLogout()}
        className="rounded-md px-3 py-2 text-sm font-medium text-muted hover:text-ink"
      >
        {messages.nav.logout}
      </button>
    </>
  );
}
