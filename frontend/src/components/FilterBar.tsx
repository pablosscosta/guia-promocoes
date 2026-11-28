import type { ChangeEvent, SubmitEvent } from "react";

import { useCategories, useNeighborhoods } from "../api/queries";
import { messages } from "../i18n/messages";
import type { ListParams } from "../lib/searchParams";

interface FilterBarProps {
  params: ListParams;
  onChange: (filters: Omit<ListParams, "page">) => void;
  searchLabel: string;
  /** Only promotions can be filtered by "valid today". */
  showToday?: boolean;
}

export function FilterBar({ params, onChange, searchLabel, showToday = false }: FilterBarProps) {
  const categories = useCategories();
  const neighborhoods = useNeighborhoods();

  const submit = (form: HTMLFormElement) => {
    const data = new FormData(form);
    onChange({
      search: textValue(data, "search"),
      category: textValue(data, "category"),
      neighborhood: textValue(data, "neighborhood"),
      today: data.get("today") === "on",
    });
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit(event.currentTarget);
  };

  const submitOnChange = (event: ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    const form = event.currentTarget.closest("form");
    if (form !== null) {
      submit(form);
    }
  };

  const fieldClass = "w-full rounded-md border border-line bg-white px-3 py-2 text-sm";

  return (
    <form
      role="search"
      aria-label={messages.filters.label}
      onSubmit={handleSubmit}
      // Uncontrolled fields only read defaultValue on mount: remount when the URL changes or
      // when the options arrive, so a filter coming from the URL is shown as selected.
      key={`${JSON.stringify(params)}-${categories.isSuccess}-${neighborhoods.isSuccess}`}
      className="mb-8 grid gap-3 rounded-xl border border-line bg-white p-4 md:grid-cols-[2fr_1fr_1fr_auto] md:items-end"
    >
      <label className="text-sm font-medium">
        {searchLabel}
        <input
          type="search"
          name="search"
          defaultValue={params.search ?? ""}
          className={`mt-1 ${fieldClass}`}
        />
      </label>
      <label className="text-sm font-medium">
        {messages.filters.category}
        <select
          name="category"
          defaultValue={params.category ?? ""}
          onChange={submitOnChange}
          className={`mt-1 ${fieldClass}`}
        >
          <option value="">{messages.filters.all}</option>
          {categories.data?.map((category) => (
            <option key={category.id} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium">
        {messages.filters.neighborhood}
        <select
          name="neighborhood"
          defaultValue={params.neighborhood ?? ""}
          onChange={submitOnChange}
          className={`mt-1 ${fieldClass}`}
        >
          <option value="">{messages.filters.all}</option>
          {neighborhoods.data?.map((neighborhood) => (
            <option key={neighborhood.id} value={neighborhood.slug}>
              {neighborhood.name}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
      >
        {messages.filters.apply}
      </button>
      {showToday && (
        <label className="flex items-center gap-2 text-sm md:col-span-4">
          <input
            type="checkbox"
            name="today"
            defaultChecked={params.today}
            onChange={submitOnChange}
            className="size-4 accent-brand-700"
          />
          {messages.filters.availableToday}
        </label>
      )}
    </form>
  );
}

function textValue(data: FormData, name: string): string | undefined {
  const value = data.get(name);
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}
