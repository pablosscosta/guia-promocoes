import type { Establishment } from "../api/types";
import { messages } from "../i18n/messages";
import { useRegion } from "../region/context";

const text = messages.map;

/** Half the width and height of the map window around the point, in degrees (~1.5 km). */
const SPAN = { latitude: 0.007, longitude: 0.012 };

/**
 * OpenStreetMap embed, no map library: the establishment's own coordinates when it has them,
 * otherwise the region's center with a notice that the location is only illustrative.
 * Nothing is shown when neither exists. See docs/adr/0007.
 */
export function EstablishmentMap({ establishment }: { establishment: Establishment }) {
  const { region } = useRegion();
  const own =
    establishment.latitude !== null && establishment.longitude !== null
      ? { latitude: Number(establishment.latitude), longitude: Number(establishment.longitude) }
      : null;
  const point = own ?? region.map_center;
  if (point === null) {
    return null;
  }

  const { latitude, longitude } = point;
  const bbox = [
    longitude - SPAN.longitude,
    latitude - SPAN.latitude,
    longitude + SPAN.longitude,
    latitude + SPAN.latitude,
  ]
    .map((value) => value.toFixed(6))
    .join(",");
  const marker = `${latitude.toFixed(6)},${longitude.toFixed(6)}`;
  const embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${marker}`;
  const fullMapUrl = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`;

  return (
    <section aria-labelledby="map-title" className="mt-8">
      <h2 id="map-title" className="mb-4 text-2xl font-semibold">
        {text.title}
      </h2>
      <iframe
        title={text.frameTitle(establishment.name)}
        src={embedUrl}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="aspect-video w-full rounded-xl border border-line md:aspect-[21/9]"
      />
      {own === null && (
        <p className="mt-2 text-sm text-muted">{text.illustrative(region.region_name)}</p>
      )}
      <a
        href={fullMapUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-1 inline-block py-3 text-sm font-medium text-brand-700 hover:underline"
      >
        {text.open}
      </a>
    </section>
  );
}
