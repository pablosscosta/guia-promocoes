import type { FieldErrors } from "../api/client";
import { useCategories, useNeighborhoods } from "../api/queries";
import type { Establishment } from "../api/types";
import { messages } from "../i18n/messages";
import { fieldError } from "../lib/errors";
import { CheckboxGroup, SelectField, TextAreaField, TextField } from "./Field";

const text = messages.establishmentForm;

interface EstablishmentFieldsProps {
  initial?: Establishment | undefined;
  errors: FieldErrors | undefined;
  /** "establishment" when nested in the sign-up payload, "" when editing. */
  errorPrefix?: string;
}

/** Uncontrolled fields, read back with readEstablishmentFields() from lib/forms. */
export function EstablishmentFields({
  initial,
  errors,
  errorPrefix = "",
}: EstablishmentFieldsProps) {
  const categories = useCategories();
  const neighborhoods = useNeighborhoods();
  const error = (field: string) =>
    fieldError(errors, errorPrefix === "" ? field : `${errorPrefix}.${field}`);

  return (
    <fieldset className="grid gap-4">
      <legend className="mb-2 text-lg font-semibold">{text.section}</legend>
      <TextField
        label={text.name}
        name="name"
        required
        defaultValue={initial?.name}
        error={error("name")}
      />
      <TextAreaField
        label={text.description}
        name="description"
        optional
        defaultValue={initial?.description}
        error={error("description")}
      />
      <TextField
        label={text.address}
        name="address"
        required
        defaultValue={initial?.address}
        error={error("address")}
      />
      {neighborhoods.data !== undefined && (
        <SelectField
          label={text.neighborhood}
          name="neighborhood"
          required
          defaultValue={initial?.neighborhood.id ?? ""}
          error={error("neighborhood")}
        >
          <option value="" disabled>
            {text.chooseNeighborhood}
          </option>
          {neighborhoods.data.map((neighborhood) => (
            <option key={neighborhood.id} value={neighborhood.id}>
              {neighborhood.name}
            </option>
          ))}
        </SelectField>
      )}
      {categories.data !== undefined && (
        <CheckboxGroup
          legend={text.categories}
          name="categories"
          options={categories.data.map((category) => ({
            value: String(category.id),
            label: category.name,
          }))}
          defaultChecked={initial?.categories.map((category) => String(category.id)) ?? []}
          error={error("categories")}
        />
      )}
      <div className="grid gap-4 md:grid-cols-3">
        <TextField
          label={text.phone}
          name="phone"
          type="tel"
          optional
          defaultValue={initial?.phone}
          error={error("phone")}
        />
        <TextField
          label={text.whatsapp}
          name="whatsapp"
          type="tel"
          optional
          defaultValue={initial?.whatsapp}
          error={error("whatsapp")}
        />
        <TextField
          label={text.instagram}
          name="instagram"
          optional
          hint={text.instagramHint}
          defaultValue={initial?.instagram}
          error={error("instagram")}
        />
      </div>
    </fieldset>
  );
}
