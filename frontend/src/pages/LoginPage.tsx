import { useState, type SubmitEvent } from "react";
import { Link, Navigate, useLocation } from "react-router";

import { ApiError } from "../api/client";
import { useAuth } from "../auth/context";
import { FormError, SubmitButton, TextField } from "../components/Field";
import { PageTitle } from "../components/PageTitle";
import { messages } from "../i18n/messages";
import { formErrorMessage } from "../lib/errors";
import { readText } from "../lib/forms";

const text = messages.auth;

export function LoginPage() {
  const { user, login } = useAuth();
  const location = useLocation();
  const [error, setError] = useState<string | undefined>();
  const [pending, setPending] = useState(false);

  // Single place that leaves this page: right after login, and when already logged in.
  if (user !== null) {
    return <Navigate to={redirectTarget(location.state)} replace />;
  }

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError(undefined);
    try {
      await login(readText(data, "username"), readText(data, "password"));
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
      <p className="mt-6 text-sm text-muted">
        {text.noAccount}{" "}
        <Link to="/cadastro" className="font-medium text-brand-700 hover:underline">
          {messages.nav.register}
        </Link>
      </p>
    </div>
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
