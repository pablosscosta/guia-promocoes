import { useState, type SubmitEvent } from "react";
import { Link, Navigate } from "react-router";

import { useAuth } from "../auth/context";
import { EstablishmentFields } from "../components/EstablishmentFields";
import { FormError, SubmitButton, TextField } from "../components/Field";
import { PageTitle } from "../components/PageTitle";
import { messages } from "../i18n/messages";
import { fieldError, formErrorMessage, validationErrors } from "../lib/errors";
import { readEstablishmentFields, readText } from "../lib/forms";

const text = messages.auth;

export function RegisterPage() {
  const { user, register } = useAuth();
  const [error, setError] = useState<unknown>(null);
  const [pending, setPending] = useState(false);

  // Leaves the page once the new session exists (see LoginPage).
  if (user !== null) {
    return <Navigate to="/painel" replace />;
  }

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    try {
      await register({
        username: readText(data, "username"),
        email: readText(data, "email"),
        password: readText(data, "password"),
        establishment: readEstablishmentFields(data),
      });
    } catch (caught) {
      setError(caught);
    } finally {
      setPending(false);
    }
  };

  const errors = validationErrors(error);
  // Field errors are shown next to each field; only other failures get the banner.
  const bannerMessage = errors === undefined ? formErrorMessage(error) : undefined;

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title={text.registerTitle} />
      <h1 className="text-2xl font-bold">{text.registerTitle}</h1>
      <p className="mt-2 mb-6 text-muted">{text.registerIntro}</p>
      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="grid gap-8">
        <FormError message={bannerMessage} />
        <fieldset className="grid gap-4">
          <legend className="mb-2 text-lg font-semibold">{text.accountSection}</legend>
          <TextField
            label={text.username}
            name="username"
            autoComplete="username"
            required
            error={fieldError(errors, "username")}
          />
          <TextField
            label={text.email}
            name="email"
            type="email"
            autoComplete="email"
            required
            error={fieldError(errors, "email")}
          />
          <TextField
            label={text.password}
            name="password"
            type="password"
            autoComplete="new-password"
            required
            error={fieldError(errors, "password")}
          />
        </fieldset>
        <EstablishmentFields errors={errors} errorPrefix="establishment" />
        <div>
          <SubmitButton pending={pending} pendingLabel={text.registering}>
            {text.submitRegister}
          </SubmitButton>
        </div>
      </form>
      <p className="mt-6 text-sm text-muted">
        {text.hasAccount}{" "}
        <Link to="/entrar" className="font-medium text-brand-700 hover:underline">
          {messages.nav.login}
        </Link>
      </p>
    </div>
  );
}
