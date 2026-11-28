import {
  useId,
  useMemo,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

import { messages } from "../i18n/messages";
import { useRegion } from "../region/context";
import { createMoneyInput } from "../region/format";

// 44px tall and 16px text on phones: comfortable to tap, and iOS does not zoom into the field.
const controlClass =
  "mt-1 min-h-11 w-full rounded-md border bg-white px-3 py-2 text-base md:text-sm aria-invalid:border-danger";

interface FieldShellProps {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  optional?: boolean | undefined;
  children: ReactNode;
}

/** Label, hint and error wired to the control with ids, so screen readers announce them. */
function FieldShell({ id, label, error, hint, optional, children }: FieldShellProps) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {optional === true && (
          <span className="font-normal text-muted"> ({messages.common.optional})</span>
        )}
      </label>
      {children}
      {hint !== undefined && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      )}
      {error !== undefined && (
        <p id={`${id}-error`} className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function describedBy(id: string, error?: string, hint?: string): string | undefined {
  const ids = [
    hint === undefined ? null : `${id}-hint`,
    error === undefined ? null : `${id}-error`,
  ];
  const value = ids.filter((item) => item !== null).join(" ");
  return value === "" ? undefined : value;
}

type ShellProps = Omit<FieldShellProps, "id" | "children">;

export function TextField({
  label,
  error,
  hint,
  optional,
  ...inputProps
}: ShellProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} optional={optional}>
      <input
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`${controlClass} border-line`}
        {...inputProps}
      />
    </FieldShell>
  );
}

export function TextAreaField({
  label,
  error,
  hint,
  optional,
  ...textareaProps
}: ShellProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} optional={optional}>
      <textarea
        id={id}
        rows={3}
        aria-invalid={error !== undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`${controlClass} border-line`}
        {...textareaProps}
      />
    </FieldShell>
  );
}

export function SelectField({
  label,
  error,
  hint,
  optional,
  children,
  ...selectProps
}: ShellProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} optional={optional}>
      <select
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`${controlClass} border-line`}
        {...selectProps}
      >
        {children}
      </select>
    </FieldShell>
  );
}

interface CurrencyFieldProps extends ShellProps {
  name: string;
  /** Value as the API sends it, e.g. "15.90". */
  defaultValue: string | null | undefined;
}

/**
 * Money input with a live mask ("1590" is shown as "R$ 15,90") in the region's currency.
 * The visible field holds the mask; a hidden input submits the API value ("15.90").
 */
export function CurrencyField({
  label,
  error,
  hint,
  optional,
  name,
  defaultValue,
}: CurrencyFieldProps) {
  const id = useId();
  const { region } = useRegion();
  const money = useMemo(
    () => createMoneyInput(region.locale, region.currency),
    [region.locale, region.currency],
  );
  const [minor, setMinor] = useState(() => money.fromApi(defaultValue));

  return (
    <FieldShell id={id} label={label} error={error} hint={hint} optional={optional}>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={money.display(minor)}
        onChange={(event) => {
          setMinor(money.digits(event.target.value));
        }}
        aria-invalid={error !== undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`${controlClass} border-line`}
      />
      <input type="hidden" name={name} value={money.toApi(minor)} />
    </FieldShell>
  );
}

interface CheckboxGroupProps {
  legend: string;
  name: string;
  options: { value: string; label: string }[];
  defaultChecked: string[];
  error?: string | undefined;
}

export function CheckboxGroup({
  legend,
  name,
  options,
  defaultChecked,
  error,
}: CheckboxGroupProps) {
  const errorId = useId();
  return (
    <fieldset aria-describedby={error === undefined ? undefined : errorId}>
      <legend className="text-sm font-medium">{legend}</legend>
      {/* Pills: the real checkbox stays for keyboards and screen readers, visually hidden. */}
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center rounded-full border border-line px-4 text-sm font-medium has-checked:border-brand-700 has-checked:bg-brand-700 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-600"
          >
            <input
              type="checkbox"
              name={name}
              value={option.value}
              defaultChecked={defaultChecked.includes(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
      {error !== undefined && (
        <p id={errorId} className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function FormError({ message }: { message: string | undefined }) {
  if (message === undefined) {
    return null;
  }
  return (
    <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm text-danger">
      {message}
    </p>
  );
}

interface SubmitButtonProps {
  pending: boolean;
  children: ReactNode;
  /** Text while the request runs, e.g. "Entrando…" on the login form. */
  pendingLabel?: string;
}

export function SubmitButton({
  pending,
  children,
  pendingLabel = messages.common.saving,
}: SubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-11 rounded-md bg-brand-700 px-5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
