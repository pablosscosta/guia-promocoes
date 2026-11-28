import { useId, useRef, useState, type ChangeEvent, type SubmitEvent } from "react";

import { useCategories, useNeighborhoods } from "../api/queries";
import { messages } from "../i18n/messages";
import type { ListParams } from "../lib/searchParams";
import { ANY, selectValue, whenFromForm, type When } from "../lib/when";
import { useRegion } from "../region/context";
import { todayIn, weekdayNames } from "../region/format";

const text = messages.filters;

type Filters = Omit<ListParams, "page">;

interface FilterBarProps {
  params: ListParams;
  onChange: (filters: Filters) => void;
  searchLabel: string;
  /** Only promotions can be filtered by when they are valid. */
  showWhen?: boolean;
}

const fieldClass =
  "mt-1 min-h-11 w-full rounded-md border border-line bg-white px-3 py-2 text-base md:text-sm";
const chipClass =
  "min-h-11 rounded-full border border-line px-4 text-sm font-medium aria-pressed:border-brand-700 aria-pressed:bg-brand-700 aria-pressed:text-white";

/**
 * Search is always visible; on phones the other filters fold behind a "Filtros (n)" button
 * so the list starts on the first screen. On larger screens everything stays open.
 */
export function FilterBar({ params, onChange, searchLabel, showWhen = false }: FilterBarProps) {
  const categories = useCategories();
  const neighborhoods = useNeighborhoods();
  const { region } = useRegion();
  const formRef = useRef<HTMLFormElement>(null);
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [pickingDate, setPickingDate] = useState(false);

  const read = (when?: When): Filters => {
    const data = new FormData(formRef.current ?? undefined);
    return {
      search: textValue(data, "search"),
      category: textValue(data, "category"),
      neighborhood: textValue(data, "neighborhood"),
      when:
        when ??
        (showWhen
          ? whenFromForm(textValue(data, "quando") ?? "", textValue(data, "data") ?? "")
          : ANY),
    };
  };

  const submit = (when?: When) => {
    onChange(read(when));
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit();
  };

  const handleWhenChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const choosingDate = event.currentTarget.value === "data";
    setPickingDate(choosingDate);
    if (!choosingDate) {
      submit();
    }
  };

  const toggleQuick = (kind: "today" | "tomorrow") => {
    setPickingDate(false);
    submit(params.when.kind === kind ? ANY : { kind });
  };

  const clear = () => {
    setPickingDate(false);
    onChange({ search: undefined, category: undefined, neighborhood: undefined, when: ANY });
  };

  const activeCount = [
    params.category !== undefined,
    params.neighborhood !== undefined,
    params.when.kind !== "any",
  ].filter(Boolean).length;
  const showDateInput = pickingDate || params.when.kind === "date";
  const dayNames = weekdayNames(region.locale);

  return (
    <form
      ref={formRef}
      role="search"
      aria-label={text.label}
      onSubmit={handleSubmit}
      // Uncontrolled fields only read defaultValue on mount: remount when the URL changes, so
      // the fields show the filters in effect (e.g. after "Limpar filtros").
      key={JSON.stringify(params)}
      className="mb-8 grid gap-3 rounded-xl border border-line bg-white p-4"
    >
      <div className="flex items-end gap-2">
        <label className="flex-1 text-sm font-medium">
          {searchLabel}
          <input
            type="search"
            name="search"
            defaultValue={params.search ?? ""}
            className={fieldClass}
          />
        </label>
        <button
          type="submit"
          className="min-h-11 rounded-md bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800"
        >
          {text.apply}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {showWhen && (
          <div role="group" aria-label={text.quickWhen} className="flex gap-2">
            <button
              type="button"
              aria-pressed={params.when.kind === "today"}
              onClick={() => {
                toggleQuick("today");
              }}
              className={chipClass}
            >
              {text.today}
            </button>
            <button
              type="button"
              aria-pressed={params.when.kind === "tomorrow"}
              onClick={() => {
                toggleQuick("tomorrow");
              }}
              className={chipClass}
            >
              {text.tomorrow}
            </button>
          </div>
        )}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => {
            setOpen(!open);
          }}
          className="min-h-11 rounded-full border border-line px-4 text-sm font-medium md:hidden"
        >
          {text.toggle(activeCount)}
        </button>
        {(activeCount > 0 || params.search !== undefined) && (
          <button
            type="button"
            onClick={clear}
            className="min-h-11 px-2 text-sm font-medium text-brand-700 hover:underline"
          >
            {text.clear}
          </button>
        )}
      </div>

      <div id={panelId} className={`${open ? "grid" : "hidden"} gap-3 md:grid md:grid-cols-3`}>
        <label className="text-sm font-medium">
          {text.category}
          <select
            // Remount once the options arrive, so a category from the URL shows as selected.
            key={`category-${categories.isSuccess}`}
            name="category"
            defaultValue={params.category ?? ""}
            onChange={() => {
              submit();
            }}
            className={fieldClass}
          >
            <option value="">{text.all}</option>
            {categories.data?.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          {text.neighborhood}
          <select
            key={`neighborhood-${neighborhoods.isSuccess}`}
            name="neighborhood"
            defaultValue={params.neighborhood ?? ""}
            onChange={() => {
              submit();
            }}
            className={fieldClass}
          >
            <option value="">{text.all}</option>
            {neighborhoods.data?.map((neighborhood) => (
              <option key={neighborhood.id} value={neighborhood.slug}>
                {neighborhood.name}
              </option>
            ))}
          </select>
        </label>
        {showWhen && (
          <div className="grid gap-3">
            <label className="text-sm font-medium">
              {text.when}
              <select
                name="quando"
                defaultValue={showDateInput ? "data" : selectValue(params.when)}
                onChange={handleWhenChange}
                className={fieldClass}
              >
                <option value="">{text.anyDay}</option>
                <option value="hoje">{text.today}</option>
                <option value="amanha">{text.tomorrow}</option>
                {dayNames.map((name, index) => (
                  <option key={name} value={`dia-${index}`}>
                    {capitalize(name, region.locale)}
                  </option>
                ))}
                <option value="data">{text.pickDate}</option>
              </select>
            </label>
            {showDateInput && (
              <label className="text-sm font-medium">
                {text.date}
                <input
                  type="date"
                  name="data"
                  min={todayIn(region.time_zone)}
                  defaultValue={params.when.kind === "date" ? params.when.date : ""}
                  onChange={(event) => {
                    if (event.currentTarget.value !== "") {
                      submit();
                    }
                  }}
                  className={fieldClass}
                />
              </label>
            )}
          </div>
        )}
      </div>
    </form>
  );
}

function textValue(data: FormData, name: string): string | undefined {
  const value = data.get(name);
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}

function capitalize(value: string, locale: string): string {
  return value.charAt(0).toLocaleUpperCase(locale) + value.slice(1);
}
