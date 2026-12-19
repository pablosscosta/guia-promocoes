/**
 * The price-tag mark from the brand guide (same drawing as public/favicon.svg). Decorative: the
 * product name always sits next to it.
 */
export function BrandIcon({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" className={className}>
      <rect width="32" height="32" rx="8" className="fill-brand-700" />
      <path
        d="M9 9h8.6l6.4 6.4-8.6 8.6L9 17.6z"
        fill="none"
        className="stroke-white"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <circle cx="13.5" cy="13.5" r="1.8" className="fill-white" />
    </svg>
  );
}
