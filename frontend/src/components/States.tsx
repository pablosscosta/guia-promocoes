import type { ReactNode } from "react";

import { messages } from "../i18n/messages";

export function LoadingState() {
  return (
    <p role="status" className="py-12 text-center text-muted">
      {messages.common.loading}
    </p>
  );
}

interface ErrorStateProps {
  message?: string | undefined;
  onRetry?: (() => void) | undefined;
}

export function ErrorState({ message = messages.common.loadError, onRetry }: ErrorStateProps) {
  return (
    <div role="alert" className="rounded-lg border border-danger/20 bg-danger-soft p-6 text-center">
      <p className="text-danger">{message}</p>
      {onRetry !== undefined && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-md border border-danger/30 px-4 py-2 text-sm font-medium text-danger hover:bg-white"
        >
          {messages.common.retry}
        </button>
      )}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed border-line p-8 text-center text-muted">
      {children}
    </p>
  );
}
