import { ApiError, type FieldErrors } from "../api/client";
import { messages } from "../i18n/messages";

/**
 * First validation message for a field, following DRF's nesting with a dotted path:
 * fieldError(errors, "establishment.name").
 */
export function fieldError(errors: FieldErrors | undefined, path: string): string | undefined {
  let current: unknown = errors;
  for (const key of path.split(".")) {
    if (typeof current !== "object" || current === null || Array.isArray(current)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }
  if (Array.isArray(current) && typeof current[0] === "string") {
    return current[0];
  }
  return typeof current === "string" ? current : undefined;
}

export function validationErrors(error: unknown): FieldErrors | undefined {
  return error instanceof ApiError && error.status === 400 ? error.fieldErrors : undefined;
}

/** Message for errors that are not about a specific field. */
export function formErrorMessage(error: unknown): string | undefined {
  if (error === null || error === undefined) {
    return undefined;
  }
  if (error instanceof ApiError) {
    if (error.status === 400) {
      return fieldError(error.fieldErrors, "non_field_errors");
    }
    if (error.status === 429) {
      return messages.auth.tooManyAttempts;
    }
  }
  return messages.common.unexpectedError;
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}
