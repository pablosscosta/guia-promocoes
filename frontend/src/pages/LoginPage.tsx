import { useState, type SubmitEvent } from "react";
import { Link, Navigate, useLocation } from "react-router";

import { ApiError } from "../api/client";
import { useAuth } from "../auth/context";
import { FormError, SubmitButton, TextField } from "../components/Field";
import { PageTitle } from "../components/PageTitle";
import { messages } from "../i18n/messages";
import { formErrorMessage } from "../lib/errors";
import { readText } from "../lib/forms";
import { useRegion } from "../region/context";

const text = messages.auth;

export function LoginPage() {
  const { user, login } = useAuth();
  const { region } = useRegion();
  const location = useLocation();
  const [error, setError] = useState<string | undefined>();
  const [pending, setPending] = useState(false);

  // Single place that leaves this page: right after login, and when already logged in.
  if (user !== null) {
    return <Navigate to={redirectTarget(location.state)} replace />;
  }

  const attemptLogin = async (username: string, password: string) => {
    setPending(true);
    setError(undefined);
    try {
      await login(username, password);
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status === 401
          ? text.invalidCredentials
          : formErrorMessage(caught),
      );
    } finally {
      setPending(false);
    }
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    await attemptLogin(readText(data, "username"), readText(data, "password"));
  };

  return (
    <div className="mx-auto max-w-sm">
      <PageTitle title={text.loginTitle} />
      <h1 className="mb-6 text-2xl font-bold">{text.loginTitle}</h1>
      <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4">
        <FormError message={error} />
        <TextField label={text.username} name="username" autoComplete="username" required />
        <TextField
          label={text.password}
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        <SubmitButton pending={pending} pendingLabel={text.loggingIn}>
          {text.submitLogin}
        </SubmitButton>
      </form>
      {region.demo_login !== null && (
        <DemoLogin
          login={region.demo_login}
          pending={pending}
          onUse={(username, password) => void attemptLogin(username, password)}
        />
      )}
      <p className="mt-6 text-sm text-muted">
        {text.noAccount}{" "}
        <Link to="/cadastro" className="font-medium text-brand-700 hover:underline">
          {messages.nav.register}
        </Link>
      </p>
    </div>
  );
}

interface DemoLoginProps {
  login: { username: string; password: string };
  pending: boolean;
  onUse: (username: string, password: string) => void;
}

/** Shown only on demonstration instances, so visitors can try the merchant panel. */
function DemoLogin({ login, pending, onUse }: DemoLoginProps) {
  return (
    <section
      aria-labelledby="demo-login-title"
      className="mt-6 rounded-xl border border-accent-500/40 bg-accent-500/10 p-4"
    >
      <h2 id="demo-login-title" className="font-semibold">
        {text.demoTitle}
      </h2>
      <p className="mt-1 text-sm text-muted">{text.demoText}</p>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-2 text-sm">
        <dt>{text.username}:</dt>
        <dd className="font-medium whitespace-nowrap">{login.username}</dd>
        <dt>{text.password}:</dt>
        <dd className="font-medium whitespace-nowrap">{login.password}</dd>
      </dl>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          onUse(login.username, login.password);
        }}
        className="mt-3 min-h-11 w-full rounded-md border border-brand-700 px-4 text-sm font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-60"
      >
        {text.demoButton}
      </button>
    </section>
  );
}

/** Where RequireMerchant sent the user from, so login returns them there. */
function redirectTarget(state: unknown): string {
  if (typeof state === "object" && state !== null && "from" in state) {
    const { from } = state;
    if (typeof from === "string" && from.startsWith("/")) {
      return from;
    }
  }
  return "/painel";
}
