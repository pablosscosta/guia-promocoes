import { messages } from "../i18n/messages";

/** Must match the backend's PAGE_SIZE. */
export const PAGE_SIZE = 20;

interface PaginationProps {
  page: number;
  count: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, count, onChange }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  if (totalPages === 1) {
    return null;
  }

  const buttonClass =
    "rounded-md border border-line bg-white px-4 py-2 text-sm font-medium disabled:opacity-40";

  return (
    <nav
      aria-label={messages.pagination.label}
      className="mt-8 flex items-center justify-center gap-4"
    >
      <button
        type="button"
        className={buttonClass}
        disabled={page <= 1}
        onClick={() => {
          onChange(page - 1);
        }}
      >
        {messages.pagination.previous}
      </button>
      <span className="text-sm text-muted">{messages.pagination.page(page, totalPages)}</span>
      <button
        type="button"
        className={buttonClass}
        disabled={page >= totalPages}
        onClick={() => {
          onChange(page + 1);
        }}
      >
        {messages.pagination.next}
      </button>
    </nav>
  );
}
