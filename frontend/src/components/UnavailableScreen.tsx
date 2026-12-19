import { messages } from "../i18n/messages";
import { BrandIcon } from "./BrandIcon";
import { ErrorState } from "./States";

/**
 * Shown when the region settings never arrive. Without them there is no site name, city or
 * navigation, so the screen keeps just the product's mark and explains what happened.
 */
export function UnavailableScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex min-h-15 max-w-6xl items-center gap-2 px-4 text-base font-bold text-brand-700 md:text-lg">
          <BrandIcon />
          {messages.site.product}
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-8">
        <ErrorState message={messages.common.serverUnavailable} onRetry={onRetry} />
      </main>
    </div>
  );
}
