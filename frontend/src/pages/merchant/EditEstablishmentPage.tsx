import type { SubmitEvent } from "react";
import { Link, useNavigate } from "react-router";

import { useMyEstablishment, useUpdateEstablishment } from "../../api/queries";
import { EstablishmentFields } from "../../components/EstablishmentFields";
import { FormError, SubmitButton } from "../../components/Field";
import { PageTitle } from "../../components/PageTitle";
import { ErrorState, LoadingState } from "../../components/States";
import { messages } from "../../i18n/messages";
import { formErrorMessage, validationErrors } from "../../lib/errors";
import { readEstablishmentFields } from "../../lib/forms";

const text = messages.dashboard;

export function EditEstablishmentPage() {
  const establishment = useMyEstablishment();
  const update = useUpdateEstablishment();
  const navigate = useNavigate();

  if (establishment.isPending) {
    return <LoadingState />;
  }
  if (establishment.isError) {
    return <ErrorState onRetry={() => void establishment.refetch()} />;
  }

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    update.mutate(readEstablishmentFields(new FormData(event.currentTarget)), {
      onSuccess: () => void navigate("/painel"),
    });
  };

  const errors = validationErrors(update.error);

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title={text.editEstablishmentTitle} />
      <Link to="/painel" className="text-sm font-medium text-brand-700 hover:underline">
        ← {messages.common.back}
      </Link>
      <h1 className="mt-2 mb-6 text-2xl font-bold">{text.editEstablishmentTitle}</h1>
      <form onSubmit={handleSubmit} noValidate className="grid gap-6">
        <FormError message={errors === undefined ? formErrorMessage(update.error) : undefined} />
        <EstablishmentFields initial={establishment.data} errors={errors} />
        <div>
          <SubmitButton pending={update.isPending}>{messages.common.save}</SubmitButton>
        </div>
      </form>
    </div>
  );
}
