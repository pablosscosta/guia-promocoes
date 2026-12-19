import { BrandIcon } from "./BrandIcon";

/**
 * Low decorative band on top of the establishment page while there are no photos: it frames
 * the page with the brand colors without pretending a picture is missing.
 */
export function CoverBand() {
  return (
    <div
      aria-hidden="true"
      className="flex h-16 items-center bg-linear-to-r from-brand-700 to-brand-800 px-6 md:h-20"
    >
      <BrandIcon className="size-9 rounded-lg opacity-90 ring-2 ring-white/30" />
    </div>
  );
}
