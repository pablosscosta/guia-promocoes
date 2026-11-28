import { Link, useNavigate, useParams } from "react-router";

import { useMyPromotion, useSavePromotion } from "../../api/queries";
import type { MerchantPromotion, PromotionInput } from "../../api/types";
import { PageTitle } from "../../components/PageTitle";
import { PromotionForm } from "../../components/PromotionForm";
import { EmptyState, ErrorState, LoadingState } from "../../components/States";
import { messages } from "../../i18n/messages";
import { formErrorMessage, isNotFound, validationErrors } from "../../lib/errors";

const text = messages.promotionForm;

export function NewPromotionPage() {
  return <PromotionEditor title={text.newTitle} />;
}

export function EditPromotionPage() {
  const id = Number(useParams().id);
  const promotion = useMyPromotion(id);

  if (promotion.isPending) {
    return <LoadingState />;
  }
  if (promotion.isError) {
    return isNotFound(promotion.error) ? (
      <EmptyState>{text.notFound}</EmptyState>
    ) : (
      <ErrorState onRetry={() => void promotion.refetch()} />
    );
  }
  return <PromotionEditor title={text.editTitle} initial={promotion.data} />;
}

interface PromotionEditorProps {
  title: string;
  initial?: MerchantPromotion;
}

function PromotionEditor({ title, initial }: PromotionEditorProps) {
  const save = useSavePromotion(initial?.id);
  const navigate = useNavigate();
  const errors = validationErrors(save.error);

  const handleSubmit = (input: PromotionInput) => {
    save.mutate(input, { onSuccess: () => void navigate("/painel") });
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title={title} />
      <Link to="/painel" className="text-sm font-medium text-brand-700 hover:underline">
        ← {messages.common.back}
      </Link>
      <h1 className="mt-2 mb-6 text-2xl font-bold">{title}</h1>
      <PromotionForm
        initial={initial}
        errors={errors}
        formError={errors === undefined ? formErrorMessage(save.error) : undefined}
        pending={save.isPending}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
