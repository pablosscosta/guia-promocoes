import { Link } from "react-router";

import type { Establishment } from "../api/types";
import { messages } from "../i18n/messages";
import { ImagePlaceholder } from "./ImagePlaceholder";

export function EstablishmentCard({ establishment }: { establishment: Establishment }) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white shadow-sm">
      <ImagePlaceholder label={messages.images.establishment} />
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold">
          <Link
            to={`/estabelecimentos/${establishment.slug}`}
            className="inline-flex min-h-11 items-center hover:text-brand-700"
          >
            {establishment.name}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-muted">{establishment.neighborhood.name}</p>
        {establishment.description !== "" && (
          <p className="mt-3 text-sm text-ink/80">{establishment.description}</p>
        )}
        <ul className="mt-auto flex flex-wrap gap-2 pt-4">
          {establishment.categories.map((category) => (
            <li
              key={category.id}
              className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800"
            >
              {category.name}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
