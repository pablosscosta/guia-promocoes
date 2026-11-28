interface ImagePlaceholderProps {
  /** What the photo will show, e.g. "Imagem do produto". */
  label: string;
  className?: string;
}

/**
 * Reserves the space of a future photo (dish or storefront) with a neutral illustration, so
 * the layout stays the same once real images exist. Decorative: hidden from screen readers.
 */
export function ImagePlaceholder({ label, className = "" }: ImagePlaceholderProps) {
  return (
    <div
      aria-hidden="true"
      data-placeholder={label}
      className={`flex aspect-video w-full flex-col items-center justify-center gap-2 bg-linear-to-br from-brand-50 to-surface text-brand-700/60 ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-10"
      >
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="9" cy="9.5" r="1.75" />
        <path d="m3 17 5-5 4 4 3-3 6 6" />
      </svg>
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
