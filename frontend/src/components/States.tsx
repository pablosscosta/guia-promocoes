import { useEffect, useState, type ReactNode } from "react";

import { messages } from "../i18n/messages";

/** After this long, a loading screen may explain why it is taking a while. */
export const SLOW_LOADING_MS = 3000;

interface LoadingStateProps {
  /** Shown when loading takes longer than SLOW_LOADING_MS, e.g. a server waking up. */
  slowHint?: string | undefined;
}

export function LoadingState({ slowHint }: LoadingStateProps) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (slowHint === undefined) {
      return;
    }
    const timer = setTimeout(() => {
      setSlow(true);
    }, SLOW_LOADING_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [slowHint]);

  return (
    <div role="status" className="py-12 text-center text-muted">
      <p>{messages.common.loading}</p>
      {slow && slowHint !== undefined && (
        <p className="mx-auto mt-2 max-w-sm text-sm">{slowHint}</p>
      )}
    </div>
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
