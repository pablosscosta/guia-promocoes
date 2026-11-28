import type { SubmitEvent } from "react";

import type { FieldErrors } from "../api/client";
import type { MerchantPromotion, PromotionInput } from "../api/types";
import { messages } from "../i18n/messages";
import { fieldError } from "../lib/errors";
import { readText } from "../lib/forms";
import { useRegion } from "../region/context";
import { normalizeDecimal, todayIn, weekdayNames } from "../region/format";
import {
  CheckboxGroup,
  CurrencyField,
  FormError,
  SubmitButton,
  TextAreaField,
  TextField,
} from "./Field";

const text = messages.promotionForm;
const ALL_DAYS = ["0", "1", "2", "3", "4", "5", "6"];

interface PromotionFormProps {
  initial?: MerchantPromotion | undefined;
  errors: FieldErrors | undefined;
  formError: string | undefined;
  pending: boolean;
  onSubmit: (input: PromotionInput) => void;
}

export function PromotionForm({
  initial,
  errors,
  formError,
  pending,
  onSubmit,
}: PromotionFormProps) {
  const { region } = useRegion();
  const dayNames = weekdayNames(region.locale);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSubmit({
      title: readText(data, "title"),
      description: readText(data, "description"),
      regular_price: normalizeDecimal(readText(data, "regular_price")),
      promo_price: normalizeDecimal(readText(data, "promo_price")),
      starts_on: readText(data, "starts_on"),
      ends_on: readText(data, "ends_on") || null,
      weekdays: data.getAll("weekdays").map(Number),
      is_active: data.get("is_active") === "on",
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-5">
      <FormError message={formError} />
      <TextField
        label={text.title}
        name="title"
        required
        maxLength={80}
        defaultValue={initial?.title}
        error={fieldError(errors, "title")}
      />
      <TextAreaField
        label={text.description}
        name="description"
        optional
        defaultValue={initial?.description}
        error={fieldError(errors, "description")}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <CurrencyField
          label={text.regularPrice}
          name="regular_price"
          optional
          defaultValue={initial?.regular_price}
          error={fieldError(errors, "regular_price")}
        />
        <CurrencyField
          label={text.promoPrice}
          name="promo_price"
          optional
          hint={text.priceHint}
          defaultValue={initial?.promo_price}
          error={fieldError(errors, "promo_price")}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <TextField
          label={text.startsOn}
          name="starts_on"
          type="date"
          required
          defaultValue={initial?.starts_on ?? todayIn(region.time_zone)}
          error={fieldError(errors, "starts_on")}
        />
        <TextField
          label={text.endsOn}
          name="ends_on"
          type="date"
          optional
          hint={text.endsOnHint}
          defaultValue={initial?.ends_on ?? ""}
          error={fieldError(errors, "ends_on")}
        />
      </div>
      <CheckboxGroup
        legend={text.weekdays}
        name="weekdays"
        options={dayNames.map((label, index) => ({ value: String(index), label }))}
        defaultChecked={initial?.weekdays.map(String) ?? ALL_DAYS}
        error={fieldError(errors, "weekdays")}
      />
      <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
        <input
          type="checkbox"
          name="is_active"
          defaultChecked={initial?.is_active ?? true}
          className="size-5 accent-brand-700"
        />
        {text.isActive}
      </label>
      <div>
        <SubmitButton pending={pending}>{messages.common.save}</SubmitButton>
      </div>
    </form>
  );
}
