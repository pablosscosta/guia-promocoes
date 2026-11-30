import { useId, useState, type MouseEvent } from "react";
import { Link, NavLink, Outlet, ScrollRestoration, useNavigate } from "react-router";

import { useAuth } from "../auth/context";
import { messages } from "../i18n/messages";
import { useRegion } from "../region/context";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center rounded-md px-3 text-base font-medium md:text-sm ${
    isActive ? "bg-brand-50 text-brand-800" : "text-muted hover:text-ink"
  }`;

export function Layout() {
  const { region, siteTitle } = useRegion();
  const [menuOpen, setMenuOpen] = useState(false);
  const navId = useId();

  // Choosing any link or button inside the menu closes it (phones only; on larger screens the
  // navigation is always visible).
  const closeOnChoice = (event: MouseEvent<HTMLElement>) => {
    if (event.target instanceof Element && event.target.closest("a, button") !== null) {
      setMenuOpen(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      {region.demo_notice !== "" && (
        <p className="bg-accent-500 px-4 py-1.5 text-center text-xs font-medium text-ink md:py-2 md:text-sm">
          {region.demo_notice}
        </p>
      )}
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 px-4 py-2 md:py-3">
          <Link
            to="/"
            className="flex min-h-11 items-center text-base font-bold text-brand-700 md:text-lg"
          >
            {siteTitle}
          </Link>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls={navId}
            onClick={() => {
              setMenuOpen(!menuOpen);
            }}
            className="min-h-11 rounded-md border border-line px-4 text-sm font-medium md:hidden"
          >
            {messages.nav.menu}
          </button>
          <nav
            id={navId}
            aria-label={messages.nav.main}
            onClick={closeOnChoice}
            className={`${menuOpen ? "flex" : "hidden"} w-full flex-col gap-1 pb-2 md:flex md:w-auto md:flex-row md:items-center md:pb-0`}
          >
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
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:py-8">
        <Outlet />
      </main>
      {/* New pages open at the top; back and forward return to where the visitor was. */}
      <ScrollRestoration />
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
        className="flex min-h-11 items-center rounded-md px-3 text-left text-base font-medium text-muted hover:text-ink md:text-sm"
      >
        {messages.nav.logout}
      </button>
    </>
  );
}
